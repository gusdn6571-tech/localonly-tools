import assert from "node:assert/strict";
import { test } from "node:test";
import { HEIC_FAILURE_MESSAGE, HEIC_PROBE, HEIC_SNIFF_BYTES, heicColorSpace, heicFailure, isHeic } from "./heic.ts";

// --- Tiny builders for synthetic files -------------------------------------

const be16 = (n: number) => [(n >> 8) & 0xff, n & 0xff];
const be32 = (n: number) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
const chars = (s: string) => [...Buffer.from(s, "latin1")];

const box = (type: string, ...payload: number[][]) => {
  const body = payload.flat();
  return [...be32(body.length + 8), ...chars(type), ...body];
};
/** A box whose payload starts with a version byte and three flag bytes. */
const fullBox = (type: string, version: number, flags: number, ...payload: number[][]) =>
  box(type, [version, ...be32(flags).slice(1)], ...payload);

const ftyp = (major: string, ...compatible: string[]) => box("ftyp", chars(major), be32(0), ...compatible.map(chars));

const fixed = (n: number) => be32(Math.round(n * 65536) >>> 0);

/** An ICC profile with nothing in it but the three colorant tags. */
function icc(colorants: Record<string, [number, number, number]>): number[] {
  const names = Object.keys(colorants);
  const tableEnd = 132 + names.length * 12;
  const table = names.flatMap((name, i) => [...chars(name), ...be32(tableEnd + i * 20), ...be32(20)]);
  const tags = names.flatMap((name) => [...chars("XYZ "), ...be32(0), ...colorants[name].flatMap(fixed)]);
  return [...new Array<number>(128).fill(0), ...be32(names.length), ...table, ...tags];
}

const P3 = { rXYZ: [0.5151, 0.2412, -0.0011], gXYZ: [0.292, 0.6922, 0.0419], bXYZ: [0.1571, 0.0666, 0.7841] } as const;
const SRGB = { rXYZ: [0.4361, 0.2225, 0.0139], gXYZ: [0.3851, 0.7169, 0.0971], bXYZ: [0.1431, 0.0606, 0.7141] } as const;
const ADOBE_RGB = { rXYZ: [0.6097, 0.3111, 0.0195], gXYZ: [0.2053, 0.6257, 0.0609], bXYZ: [0.1492, 0.0632, 0.7446] } as const;

const mutable = (c: Record<string, readonly [number, number, number]>) =>
  Object.fromEntries(Object.entries(c).map(([k, v]) => [k, [...v]])) as Record<string, [number, number, number]>;

const colrIcc = (colorants: Record<string, readonly [number, number, number]>, kind = "prof") =>
  box("colr", chars(kind), icc(mutable(colorants)));
const colrNclx = (primaries: number, transfer: number) =>
  box("colr", chars("nclx"), be16(primaries), be16(transfer), be16(6), [0x80]);
const ispe = fullBox("ispe", 0, 0, be32(64), be32(64));

type Options = { primary?: number; wide?: boolean; pitm?: boolean };

/** A HEIF file with no pixels: just enough structure to say which properties each item has. */
function heif(properties: number[][], items: [id: number, indexes: number[]][], options: Options = {}): Uint8Array {
  const { primary = 1, wide = false, pitm = true } = options;
  const ipma = fullBox(
    "ipma",
    wide ? 1 : 0,
    wide ? 1 : 0,
    be32(items.length),
    ...items.map(([id, indexes]) => [
      ...(wide ? be32(id) : be16(id)),
      indexes.length,
      // The top bit marks a property as essential; it is not part of the index.
      ...indexes.flatMap((index) => (wide ? be16(0x8000 | index) : [0x80 | index])),
    ]),
  );
  const meta = fullBox(
    "meta",
    0,
    0,
    fullBox("hdlr", 0, 0, be32(0), chars("pict"), be32(0), be32(0), be32(0), [0]),
    pitm ? fullBox("pitm", wide ? 1 : 0, 0, wide ? be32(primary) : be16(primary)) : [],
    box("iprp", box("ipco", ...properties), ipma),
  );
  return Uint8Array.from([...ftyp("heic", "mif1", "heic"), ...meta, ...box("mdat", [1, 2, 3, 4])]);
}

// --- isHeic ----------------------------------------------------------------

test("recognises the brands iPhones and cameras write", () => {
  assert.equal(isHeic(Uint8Array.from(ftyp("heic", "mif1", "MiHE", "miaf", "heic"))), true);
  assert.equal(isHeic(Uint8Array.from(ftyp("heix", "mif1", "heix"))), true);
  assert.equal(isHeic(Uint8Array.from(ftyp("hevc", "msf1"))), true);
});

test("accepts generic HEIF brands, whichever position they are in", () => {
  assert.equal(isHeic(Uint8Array.from(ftyp("mif1", "heic"))), true);
  assert.equal(isHeic(Uint8Array.from(ftyp("mif1"))), true);
  assert.equal(isHeic(Uint8Array.from(ftyp("msf1", "iso8"))), true);
  assert.equal(isHeic(Uint8Array.from(ftyp("isom", "mif1"))), true);
});

test("leaves AVIF to the browser even though it shares the container", () => {
  assert.equal(isHeic(Uint8Array.from(ftyp("avif", "mif1", "miaf"))), false);
  assert.equal(isHeic(Uint8Array.from(ftyp("mif1", "avif", "miaf"))), false);
  assert.equal(isHeic(Uint8Array.from(ftyp("avis", "msf1"))), false);
});

test("rejects other files, whatever they are called", () => {
  assert.equal(isHeic(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, ...chars("JFIF"), 0, 1, 1])), false);
  assert.equal(isHeic(Uint8Array.from([...chars("\x89PNG\r\n\x1a\n"), ...be32(13), ...chars("IHDR")])), false);
  assert.equal(isHeic(Uint8Array.from(ftyp("isom", "iso2", "mp41"))), false);
  assert.equal(isHeic(Uint8Array.from(ftyp("qt  "))), false);
  assert.equal(isHeic(Uint8Array.from(chars("This is a text file."))), false);
  assert.equal(isHeic(new Uint8Array(0)), false);
  assert.equal(isHeic(Uint8Array.from(chars("\0\0\0\x18ftyp"))), false);
});

test("reads only the brands inside the ftyp box", () => {
  // "heic" appears right after the box ends: it belongs to whatever comes next.
  assert.equal(isHeic(Uint8Array.from([...ftyp("isom", "mp41"), ...chars("heic")])), false);
  // A file cut off in the middle of its brand list is judged on the whole brands that are there.
  assert.equal(isHeic(Uint8Array.from(ftyp("isom", "mp41", "heic", "miaf")).subarray(0, 22)), false);
  assert.equal(isHeic(Uint8Array.from(ftyp("isom", "heic", "miaf", "mp41")).subarray(0, 22)), true);
});

test("works on a view into a larger buffer", () => {
  const padded = Uint8Array.from([9, 9, 9, ...ftyp("heic", "mif1")]);
  assert.equal(isHeic(padded.subarray(3)), true);
});

test("recognises a real HEIC file within the bytes it asks for", () => {
  const file = Uint8Array.from(Buffer.from(HEIC_PROBE, "base64"));
  assert.equal(isHeic(file.subarray(0, HEIC_SNIFF_BYTES)), true);
  assert.equal(heicColorSpace(file), "srgb");
});

// --- heicColorSpace --------------------------------------------------------

test("reports Display P3 from an ICC profile", () => {
  assert.equal(heicColorSpace(heif([ispe, colrIcc(P3)], [[1, [1, 2]]])), "display-p3");
  assert.equal(heicColorSpace(heif([ispe, colrIcc(P3, "rICC")], [[1, [1, 2]]])), "display-p3");
});

test("reports sRGB for other ICC profiles", () => {
  assert.equal(heicColorSpace(heif([colrIcc(SRGB)], [[1, [1]]])), "srgb");
  assert.equal(heicColorSpace(heif([colrIcc(ADOBE_RGB)], [[1, [1]]])), "srgb");
  // Two of the three colorants are not enough.
  assert.equal(heicColorSpace(heif([colrIcc({ rXYZ: P3.rXYZ, gXYZ: P3.gXYZ })], [[1, [1]]])), "srgb");
});

test("reports Display P3 from nclx numbers, but not for HDR transfer curves", () => {
  assert.equal(heicColorSpace(heif([colrNclx(12, 13)], [[1, [1]]])), "display-p3");
  assert.equal(heicColorSpace(heif([colrNclx(1, 13)], [[1, [1]]])), "srgb");
  assert.equal(heicColorSpace(heif([colrNclx(9, 16)], [[1, [1]]])), "srgb");
  assert.equal(heicColorSpace(heif([colrNclx(12, 16)], [[1, [1]]])), "srgb");
  assert.equal(heicColorSpace(heif([colrNclx(12, 18)], [[1, [1]]])), "srgb");
});

test("an ICC profile wins over nclx when an image has both", () => {
  assert.equal(heicColorSpace(heif([colrNclx(1, 13), colrIcc(P3)], [[1, [1, 2]]])), "display-p3");
  assert.equal(heicColorSpace(heif([colrNclx(12, 13), colrIcc(SRGB)], [[1, [1, 2]]])), "srgb");
});

test("uses the primary item's properties, not another item's", () => {
  const properties = [ispe, colrIcc(P3), colrIcc(SRGB)];
  const items: [number, number[]][] = [
    [1, [1, 3]],
    [2, [1, 2]],
  ];
  assert.equal(heicColorSpace(heif(properties, items, { primary: 1 })), "srgb");
  assert.equal(heicColorSpace(heif(properties, items, { primary: 2 })), "display-p3");
});

test("reads the wide forms of pitm and ipma", () => {
  const properties = [ispe, colrIcc(SRGB), colrIcc(P3)];
  const items: [number, number[]][] = [
    [70000, [1, 2]],
    [70001, [1, 3]],
  ];
  assert.equal(heicColorSpace(heif(properties, items, { primary: 70001, wide: true })), "display-p3");
  assert.equal(heicColorSpace(heif(properties, items, { primary: 70000, wide: true })), "srgb");
});

test("falls back to sRGB when the answer isn't in the file", () => {
  assert.equal(heicColorSpace(heif([ispe], [[1, [1]]])), "srgb");
  assert.equal(heicColorSpace(heif([colrIcc(P3)], [[1, [1]]], { pitm: false })), "srgb");
  assert.equal(heicColorSpace(heif([colrIcc(P3)], [[2, [1]]], { primary: 1 })), "srgb");
  assert.equal(heicColorSpace(Uint8Array.from(ftyp("heic", "mif1"))), "srgb");
  assert.equal(heicColorSpace(new Uint8Array(0)), "srgb");
});

test("never throws on a damaged file", () => {
  const good = heif([ispe, colrIcc(P3)], [[1, [1, 2]]]);
  for (let length = 0; length < good.length; length++) {
    assert.doesNotThrow(() => heicColorSpace(good.subarray(0, length)));
  }
  // A property index that points past the end of the list.
  assert.equal(heicColorSpace(heif([colrIcc(P3)], [[1, [5]]])), "srgb");
  // An ICC tag whose offset points outside the profile.
  const profile = icc(mutable(P3));
  profile.splice(136, 4, ...be32(0x7fffffff));
  assert.equal(heicColorSpace(heif([box("colr", chars("prof"), profile)], [[1, [1]]])), "srgb");
});

// --- heicFailure -----------------------------------------------------------

test("sorts libheif error codes into failures a person can act on", () => {
  assert.equal(heicFailure(2), "damaged"); // invalid input
  assert.equal(heicFailure(7), "damaged"); // the HEVC decoder gave up
  assert.equal(heicFailure(3), "unsupported"); // unsupported file type
  assert.equal(heicFailure(4), "unsupported"); // unsupported feature
  assert.equal(heicFailure(6), "memory");
  assert.equal(heicFailure(999), "damaged");
});

test("has a message for every failure", () => {
  for (const failure of ["load", "damaged", "unsupported", "memory"] as const) {
    assert.match(HEIC_FAILURE_MESSAGE[failure], /HEIC/);
  }
});
