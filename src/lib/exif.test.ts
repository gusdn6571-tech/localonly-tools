import assert from "node:assert/strict";
import { test } from "node:test";
import { scanMetadata, type MetaReport } from "./exif.ts";
import { stripAncillaryData } from "./strip.ts";

// --- Tiny builders for synthetic files -------------------------------------

type Value = { type: number; count: number; bytes: number[] } | { ifd: string };
type IfdSpec = { name: string; entries: [tag: number, value: Value][]; next?: string };

const le16 = (n: number) => [n & 0xff, (n >> 8) & 0xff];
const le32 = (n: number) => [n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff];
const be32 = (n: number) => le32(n).reverse();
const chars = (s: string) => [...Buffer.from(s, "latin1")];

const ascii = (s: string): Value => ({ type: 2, count: s.length + 1, bytes: [...chars(s), 0] });
const short = (n: number): Value => ({ type: 3, count: 1, bytes: le16(n) });
const long = (n: number): Value => ({ type: 4, count: 1, bytes: le32(n) });
const byte = (n: number): Value => ({ type: 1, count: 1, bytes: [n] });
const rationals = (...pairs: [number, number][]): Value => ({
  type: 5,
  count: pairs.length,
  bytes: pairs.flatMap(([n, d]) => [...le32(n), ...le32(d)]),
});

/** Little-endian TIFF: header, the IFDs back to back, then out-of-line values. */
function buildTiff(ifds: IfdSpec[]): number[] {
  const offsets = new Map<string, number>();
  let cursor = 8;
  for (const ifd of ifds) {
    offsets.set(ifd.name, cursor);
    cursor += 2 + ifd.entries.length * 12 + 4;
  }
  const dataStart = cursor;
  const head = [0x49, 0x49, 42, 0, ...le32(8)];
  const data: number[] = [];
  for (const ifd of ifds) {
    head.push(...le16(ifd.entries.length));
    for (const [tag, value] of ifd.entries) {
      if ("ifd" in value) {
        head.push(...le16(tag), ...le16(4), ...le32(1), ...le32(offsets.get(value.ifd)!));
      } else if (value.bytes.length <= 4) {
        head.push(...le16(tag), ...le16(value.type), ...le32(value.count));
        head.push(...value.bytes, ...Array<number>(4 - value.bytes.length).fill(0));
      } else {
        head.push(...le16(tag), ...le16(value.type), ...le32(value.count), ...le32(dataStart + data.length));
        data.push(...value.bytes);
      }
    }
    head.push(...le32(ifd.next ? offsets.get(ifd.next)! : 0));
  }
  return [...head, ...data];
}

const segment = (marker: number, payload: number[]) => {
  const length = payload.length + 2;
  return [0xff, marker, length >> 8, length & 0xff, ...payload];
};

function buildJpeg(segments: number[][], trailing: number[] = []): ArrayBuffer {
  // Scan data with a stuffed 0xFF00 and a restart marker, which must not end the image early.
  const scan = [0x12, 0xff, 0x00, 0x34, 0xff, 0xd0, 0x56];
  const jfif = segment(0xe0, [...chars("JFIF\0"), 1, 1, 0, 0, 1, 0, 1, 0, 0]);
  return Uint8Array.from([
    0xff, 0xd8,
    ...jfif,
    ...segments.flat(),
    ...segment(0xda, [1, 1, 0, 0, 63, 0]),
    ...scan,
    0xff, 0xd9,
    ...trailing,
  ]).buffer;
}

const pngChunk = (type: string, data: number[]) => [...be32(data.length), ...chars(type), ...data, 0, 0, 0, 0];

function buildPng(chunks: number[][], trailing: number[] = []): ArrayBuffer {
  return Uint8Array.from([
    ...chars("\x89PNG\r\n\x1a\n"),
    ...pngChunk("IHDR", [0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0]),
    ...chunks.flat(),
    ...pngChunk("IDAT", [0x78, 0x9c, 0x63, 0, 0, 0, 2, 0, 1]),
    ...pngChunk("IEND", []),
    ...trailing,
  ]).buffer;
}

function buildWebp(chunks: [fourcc: string, data: number[]][]): ArrayBuffer {
  const body = chunks.flatMap(([fourcc, data]) => [
    ...chars(fourcc),
    ...le32(data.length),
    ...data,
    ...(data.length % 2 ? [0] : []),
  ]);
  return Uint8Array.from([...chars("RIFF"), ...le32(body.length + 4), ...chars("WEBP"), ...body]).buffer;
}

const fields = (report: MetaReport) =>
  new Map(report.groups.flatMap((group) => group.fields.map((f) => [f.label, f.value] as const)));

const photoTiff = (latRef = "N", lonRef = "E") =>
  buildTiff([
    {
      name: "ifd0",
      next: "thumb",
      entries: [
        [0x010f, ascii("Apple")],
        [0x0110, ascii("iPhone 15 Pro")],
        [0x0112, short(6)],
        [0x0131, ascii("17.4.1")],
        [0x8769, { ifd: "exif" }],
        [0x8825, { ifd: "gps" }],
      ],
    },
    {
      name: "exif",
      entries: [
        [0x829a, rationals([1, 120])],
        [0x829d, rationals([18, 10])],
        [0x8827, short(64)],
        [0x9003, ascii("2024:05:01 12:34:56")],
        [0x9011, ascii("+09:00")],
        [0x920a, rationals([69, 10])],
        [0x927c, { type: 7, count: 40, bytes: Array<number>(40).fill(7) }],
        [0xa434, ascii("iPhone 15 Pro back camera 6.9mm f/1.8")],
      ],
    },
    {
      name: "gps",
      entries: [
        [1, ascii(latRef)],
        [2, rationals([37, 1], [33, 1], [59526, 1000])],
        [3, ascii(lonRef)],
        [4, rationals([126, 1], [58, 1], [406884, 10000])],
        [5, byte(0)],
        [6, rationals([385, 10])],
        [7, rationals([3, 1], [34, 1], [56, 1])],
        [0x1d, ascii("2024:05:01")],
      ],
    },
    { name: "thumb", entries: [[0x0201, long(0)], [0x0202, long(8192)]] },
  ]);

// --- Tests -----------------------------------------------------------------

test("reads camera, date, GPS and embedded blocks from a JPEG", () => {
  const xmp = `<x:xmpmeta><rdf:Description xmp:CreatorTool="Photos 9.0"/></x:xmpmeta>`;
  const report = scanMetadata(
    buildJpeg(
      [
        segment(0xe1, [...chars("Exif\0\0"), ...photoTiff()]),
        segment(0xe1, [...chars("http://ns.adobe.com/xap/1.0/\0"), ...chars(xmp)]),
        segment(0xe2, [...chars("ICC_PROFILE\0"), 1, 1, ...Array<number>(300).fill(0)]),
        segment(0xfe, chars("shot on site")),
      ],
      Array<number>(2048).fill(0xaa),
    ),
  );

  assert.equal(report.kind, "jpeg");
  assert.ok(report.gps);
  assert.ok(Math.abs(report.gps.latitude - 37.566535) < 1e-6);
  assert.ok(Math.abs(report.gps.longitude - 126.977969) < 1e-6);
  assert.equal(report.exifTagCount, 6 + 8 + 8 + 2);
  assert.deepEqual(
    report.groups.map((g) => g.title),
    ["Location", "Camera and lens", "Dates", "Author, software and notes", "Other embedded data"],
  );

  const f = fields(report);
  assert.equal(f.get("GPS coordinates"), "37.566535, 126.977969");
  assert.equal(f.get("Altitude"), "38.5 m");
  assert.equal(f.get("GPS time"), "2024-05-01 03:34:56 UTC");
  assert.equal(f.get("Camera"), "Apple iPhone 15 Pro");
  assert.equal(f.get("Lens"), "iPhone 15 Pro back camera 6.9mm f/1.8");
  assert.equal(f.get("Settings"), "1/120 s, f/1.8, ISO 64, 6.9 mm");
  assert.equal(f.get("Taken"), "2024-05-01 12:34:56 (UTC+09:00)");
  assert.equal(f.get("Software"), "17.4.1");
  assert.equal(f.get("Creator tool"), "Photos 9.0");
  assert.equal(f.get("Comment"), "shot on site");
  assert.equal(f.get("Maker notes"), "40 B of manufacturer data");
  assert.equal(f.get("Embedded thumbnail"), "8.00 KB preview image");
  assert.ok(f.has("XMP packet"));
  assert.ok(f.has("Color profile (ICC)"));
  assert.match(f.get("Data after the image") ?? "", /^2\.00 KB/);
  assert.equal(report.fieldCount, f.size);
});

test("makes southern and western coordinates negative", () => {
  const report = scanMetadata(buildJpeg([segment(0xe1, [...chars("Exif\0\0"), ...photoTiff("S", "W")])]));
  assert.ok(report.gps && report.gps.latitude < 0 && report.gps.longitude < 0);
});

test("finds nothing in a JPEG that only has image data", () => {
  const report = scanMetadata(buildJpeg([]));
  assert.equal(report.kind, "jpeg");
  assert.equal(report.fieldCount, 0);
  assert.equal(report.gps, null);
});

test("reads text chunks, XMP, EXIF and the timestamp from a PNG", () => {
  const report = scanMetadata(
    buildPng([
      pngChunk("tEXt", [...chars("Software\0"), ...chars("Snip Tool 11")]),
      pngChunk("iTXt", [...chars("XML:com.adobe.xmp\0"), 0, 0, 0, 0, ...chars("<x exif:GPSLatitude='1'/>")]),
      pngChunk("iTXt", [...chars("Comment\0"), 0, 0, ...chars("en\0"), 0, ...chars("draft v2")]),
      pngChunk("tIME", [0x07, 0xe8, 5, 1, 12, 0, 9]),
      pngChunk("eXIf", buildTiff([{ name: "ifd0", entries: [[0x013b, ascii("J. Kim")]] }])),
    ]),
  );
  const f = fields(report);
  assert.equal(report.kind, "png");
  assert.equal(f.get("Software"), "Snip Tool 11");
  assert.equal(f.get("Comment"), "draft v2");
  assert.equal(f.get("Modified"), "2024-05-01 12:00:09 UTC");
  assert.equal(f.get("Artist"), "J. Kim");
  assert.equal(f.get("GPS position"), "stored in the XMP packet");
  assert.ok(f.has("XMP packet"));
});

test("finds nothing in a bare PNG", () => {
  assert.equal(scanMetadata(buildPng([])).fieldCount, 0);
});

test("reads EXIF and XMP chunks from a WebP, including odd-sized chunks", () => {
  const tiff = buildTiff([{ name: "ifd0", entries: [[0x0110, ascii("Pixel 9")]] }]);
  const odd = tiff.length % 2 === 0 ? [...tiff, 0] : tiff;
  const report = scanMetadata(
    buildWebp([
      ["VP8 ", [1, 2, 3]],
      ["EXIF", odd],
      ["XMP ", chars("<x/>")],
    ]),
  );
  const f = fields(report);
  assert.equal(report.kind, "webp");
  assert.equal(f.get("Camera"), "Pixel 9");
  assert.ok(f.has("XMP packet"));
});

test("survives truncated and unknown files", () => {
  const truncated = new Uint8Array(buildJpeg([segment(0xe1, [...chars("Exif\0\0"), ...photoTiff()])])).slice(0, 90);
  assert.doesNotThrow(() => scanMetadata(truncated.buffer));
  assert.equal(scanMetadata(Uint8Array.from([1, 2, 3, 4]).buffer).kind, "unknown");
  assert.equal(scanMetadata(new ArrayBuffer(0)).fieldCount, 0);
});

// --- Stripping ---------------------------------------------------------------

const strip = (buffer: ArrayBuffer) => stripAncillaryData(new Uint8Array(buffer));
const toBuffer = (bytes: Uint8Array) => Uint8Array.from(bytes).buffer;

test("strips metadata segments and trailing data from a JPEG, keeping the picture", () => {
  const dirty = buildJpeg(
    [
      segment(0xe1, [...chars("Exif\0\0"), ...photoTiff()]),
      segment(0xe2, [...chars("ICC_PROFILE\0"), 1, 1, ...Array<number>(300).fill(0)]),
      segment(0xdb, [0, ...Array<number>(64).fill(16)]),
      segment(0xee, [...chars("Adobe"), 0, 100, 0, 0, 0, 0, 1]),
      segment(0xfe, chars("shot on site")),
    ],
    Array<number>(2048).fill(0xaa),
  );
  const clean = strip(dirty);
  const expected = new Uint8Array(buildJpeg([segment(0xdb, [0, ...Array<number>(64).fill(16)]), segment(0xee, [...chars("Adobe"), 0, 100, 0, 0, 0, 0, 1])]));

  assert.deepEqual(clean, expected);
  const report = scanMetadata(toBuffer(clean));
  assert.equal(report.fieldCount, 0);
  assert.equal(report.exifTagCount, 0);
});

test("returns the same JPEG when there is nothing to strip", () => {
  const bytes = new Uint8Array(buildJpeg([]));
  assert.deepEqual(stripAncillaryData(bytes), bytes);
});

test("strips text, EXIF, profile and trailing data from a PNG", () => {
  const dirty = buildPng(
    [
      pngChunk("iCCP", [...chars("Display P3\0"), 0, 1, 2, 3]),
      pngChunk("gAMA", [0, 0, 0xb1, 0x8f]),
      pngChunk("tEXt", [...chars("Software\0"), ...chars("Snip Tool 11")]),
      pngChunk("eXIf", buildTiff([{ name: "ifd0", entries: [[0x013b, ascii("J. Kim")]] }])),
      pngChunk("tIME", [0x07, 0xe8, 5, 1, 12, 0, 9]),
    ],
    Array<number>(500).fill(1),
  );
  const clean = strip(dirty);
  assert.deepEqual(clean, new Uint8Array(buildPng([pngChunk("gAMA", [0, 0, 0xb1, 0x8f])])));
  assert.equal(scanMetadata(toBuffer(clean)).fieldCount, 0);
});

test("strips metadata chunks from a WebP and clears their header flags", () => {
  const vp8x = [0x20 | 0x10 | 0x08 | 0x04, 0, 0, 0, 9, 0, 0, 9, 0, 0];
  const dirty = buildWebp([
    ["VP8X", vp8x],
    ["ICCP", [1, 2, 3]],
    ["VP8L", [0x2f, 1, 2, 3, 4]],
    ["EXIF", buildTiff([{ name: "ifd0", entries: [[0x0110, ascii("Pixel 9")]] }])],
    ["XMP ", chars("<x/>")],
  ]);
  const clean = strip(dirty);
  // Only the alpha flag (0x10) survives in the header.
  assert.deepEqual(clean, new Uint8Array(buildWebp([["VP8X", [0x10, ...vp8x.slice(1)]], ["VP8L", [0x2f, 1, 2, 3, 4]]])));
  assert.equal(scanMetadata(toBuffer(clean)).fieldCount, 0);
});

test("leaves unknown and damaged files untouched", () => {
  const unknown = Uint8Array.from([1, 2, 3, 4]);
  assert.equal(stripAncillaryData(unknown), unknown);
  const truncated = new Uint8Array(buildJpeg([segment(0xe1, [...chars("Exif\0\0"), ...photoTiff()])])).slice(0, 90);
  assert.equal(stripAncillaryData(truncated), truncated);
});
