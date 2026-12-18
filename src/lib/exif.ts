/**
 * Read-only metadata scanner for JPEG, PNG and WebP files.
 * It lists what is embedded in a file so the EXIF remover can show what a clean copy drops,
 * and so the clean copy can be checked afterwards. It never modifies the bytes.
 */
import { formatBytes } from "./files.ts";

export type MetaField = { label: string; value: string };
export type MetaGroup = { title: string; fields: MetaField[] };
export type ImageKind = "jpeg" | "png" | "webp" | "unknown";

export type MetaReport = {
  kind: ImageKind;
  groups: MetaGroup[];
  /** Number of entries listed across all groups. */
  fieldCount: number;
  /** Raw EXIF tags found, including ones not listed individually. */
  exifTagCount: number;
  gps: { latitude: number; longitude: number } | null;
};

type Buckets = {
  location: MetaField[];
  camera: MetaField[];
  dates: MetaField[];
  author: MetaField[];
  other: MetaField[];
  exifTagCount: number;
  gps: MetaReport["gps"];
};

const utf8 = new TextDecoder("utf-8");

function latin1(bytes: Uint8Array, start: number, length: number): string {
  let out = "";
  const end = Math.min(start + length, bytes.length);
  for (let i = start; i < end; i++) out += String.fromCharCode(bytes[i]);
  return out;
}

function clip(text: string, max = 160): string {
  const clean = text.replace(/[\u0000-\u001f\u007f]+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

function add(list: MetaField[], label: string, value: string): void {
  if (value) list.push({ label, value });
}

/** "2024:05:01 12:30:00" (EXIF style) to "2024-05-01 12:30:00". */
function formatDate(value: string): string {
  return value.replace(/^(\d{4}):(\d{2}):(\d{2})/, "$1-$2-$3");
}

function trimNumber(value: number): string {
  return String(Math.round(value * 10) / 10);
}

function joinDistinct(a: string, b: string): string {
  if (!a) return b;
  if (!b) return a;
  return b.toLowerCase().startsWith(a.toLowerCase()) ? b : `${a} ${b}`;
}

export function detectKind(bytes: Uint8Array): ImageKind {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (bytes.length >= 8 && latin1(bytes, 0, 8) === "\x89PNG\r\n\x1a\n") return "png";
  if (bytes.length >= 12 && latin1(bytes, 0, 4) === "RIFF" && latin1(bytes, 8, 4) === "WEBP") return "webp";
  return "unknown";
}

// --- TIFF / EXIF -----------------------------------------------------------

const TYPE_SIZE: Record<number, number> = {
  1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8,
};

type Entry = { type: number; count: number; pos: number; size: number };
type Ifd = { entries: Map<number, Entry>; next: number };

function parseTiff(bytes: Uint8Array, view: DataView, start: number, length: number, b: Buckets): void {
  const end = Math.min(start + length, bytes.length);
  if (end - start < 8) return;
  const order = view.getUint16(start);
  if (order !== 0x4949 && order !== 0x4d4d) return;
  const le = order === 0x4949;
  if (view.getUint16(start + 2, le) !== 42) return;

  const readIfd = (offset: number): Ifd | null => {
    const pos = start + offset;
    if (offset < 8 || pos + 2 > end) return null;
    const count = view.getUint16(pos, le);
    const entries = new Map<number, Entry>();
    for (let i = 0; i < count; i++) {
      const at = pos + 2 + i * 12;
      if (at + 12 > end) return { entries, next: 0 };
      const type = view.getUint16(at + 2, le);
      const values = view.getUint32(at + 4, le);
      const size = (TYPE_SIZE[type] ?? 0) * values;
      if (size === 0) continue;
      const dataPos = size <= 4 ? at + 8 : start + view.getUint32(at + 8, le);
      if (dataPos < start || dataPos + size > end) continue;
      entries.set(view.getUint16(at, le), { type, count: values, pos: dataPos, size });
    }
    const tail = pos + 2 + count * 12;
    return { entries, next: tail + 4 <= end ? view.getUint32(tail, le) : 0 };
  };

  const num = (entry: Entry | undefined, index = 0): number | null => {
    if (!entry || index >= entry.count) return null;
    const p = entry.pos + index * TYPE_SIZE[entry.type];
    switch (entry.type) {
      case 1:
      case 7:
        return view.getUint8(p);
      case 6:
        return view.getInt8(p);
      case 3:
        return view.getUint16(p, le);
      case 8:
        return view.getInt16(p, le);
      case 4:
        return view.getUint32(p, le);
      case 9:
        return view.getInt32(p, le);
      case 5: {
        const d = view.getUint32(p + 4, le);
        return d ? view.getUint32(p, le) / d : null;
      }
      case 10: {
        const d = view.getInt32(p + 4, le);
        return d ? view.getInt32(p, le) / d : null;
      }
      default:
        return null;
    }
  };

  const text = (entry: Entry | undefined): string => {
    if (!entry) return "";
    const raw = bytes.subarray(entry.pos, entry.pos + entry.size);
    const nul = raw.indexOf(0);
    return clip(utf8.decode(nul === -1 ? raw : raw.subarray(0, nul)));
  };

  const utf16 = (entry: Entry | undefined, littleEndian = true): string => {
    if (!entry) return "";
    const decoder = new TextDecoder(littleEndian ? "utf-16le" : "utf-16be");
    return clip(decoder.decode(bytes.subarray(entry.pos, entry.pos + entry.size)));
  };

  // UserComment starts with an 8-byte character-set marker.
  const userComment = (entry: Entry | undefined): string => {
    if (!entry || entry.size <= 8) return "";
    const charset = latin1(bytes, entry.pos, 8);
    const body: Entry = { ...entry, pos: entry.pos + 8, size: entry.size - 8 };
    return charset.startsWith("UNICODE") ? utf16(body, le) : text(body);
  };

  const ifd0 = readIfd(view.getUint32(start + 4, le));
  if (!ifd0) return;
  const t0 = ifd0.entries;
  b.exifTagCount += t0.size;

  add(b.camera, "Camera", joinDistinct(text(t0.get(0x010f)), text(t0.get(0x0110))));
  add(b.dates, "Modified", formatDate(text(t0.get(0x0132))));
  add(b.author, "Software", text(t0.get(0x0131)));
  add(b.author, "Artist", text(t0.get(0x013b)));
  add(b.author, "Copyright", text(t0.get(0x8298)));
  add(b.author, "Description", text(t0.get(0x010e)));
  add(b.author, "Host computer", text(t0.get(0x013c)));
  add(b.author, "Title", utf16(t0.get(0x9c9b)));
  add(b.author, "Comment", utf16(t0.get(0x9c9c)));
  add(b.author, "Author", utf16(t0.get(0x9c9d)));
  add(b.author, "Keywords", utf16(t0.get(0x9c9e)));
  add(b.author, "Subject", utf16(t0.get(0x9c9f)));

  const exifPointer = num(t0.get(0x8769));
  const exif = exifPointer ? readIfd(exifPointer) : null;
  if (exif) {
    const t = exif.entries;
    b.exifTagCount += t.size;

    const taken = formatDate(text(t.get(0x9003)));
    const zone = text(t.get(0x9011)) || text(t.get(0x9010));
    add(b.dates, "Taken", taken && zone ? `${taken} (UTC${zone})` : taken);
    add(b.dates, "Digitized", formatDate(text(t.get(0x9004))));

    add(b.camera, "Lens", joinDistinct(text(t.get(0xa433)), text(t.get(0xa434))));
    const settings: string[] = [];
    const exposure = num(t.get(0x829a));
    if (exposure && exposure > 0) {
      settings.push(exposure >= 1 ? `${trimNumber(exposure)} s` : `1/${Math.round(1 / exposure)} s`);
    }
    const aperture = num(t.get(0x829d));
    if (aperture) settings.push(`f/${trimNumber(aperture)}`);
    const iso = num(t.get(0x8827));
    if (iso) settings.push(`ISO ${iso}`);
    const focal = num(t.get(0x920a));
    if (focal) settings.push(`${trimNumber(focal)} mm`);
    add(b.camera, "Settings", settings.join(", "));
    add(b.camera, "Camera serial number", text(t.get(0xa431)));
    add(b.camera, "Lens serial number", text(t.get(0xa435)));

    add(b.author, "Camera owner", text(t.get(0xa430)));
    add(b.author, "User comment", userComment(t.get(0x9286)));
    add(b.other, "Image unique ID", text(t.get(0xa420)));
    const makerNote = t.get(0x927c);
    if (makerNote) add(b.other, "Maker notes", `${formatBytes(makerNote.size)} of manufacturer data`);
  }

  const gpsPointer = num(t0.get(0x8825));
  const gps = gpsPointer ? readIfd(gpsPointer) : null;
  if (gps) {
    const t = gps.entries;
    b.exifTagCount += t.size;
    const before = b.location.length;

    const degrees = (entry: Entry | undefined): number | null => {
      const d = num(entry, 0);
      if (d === null) return null;
      return d + (num(entry, 1) ?? 0) / 60 + (num(entry, 2) ?? 0) / 3600;
    };
    let latitude = degrees(t.get(2));
    let longitude = degrees(t.get(4));
    if (latitude !== null && longitude !== null) {
      if (text(t.get(1)).toUpperCase().startsWith("S")) latitude = -latitude;
      if (text(t.get(3)).toUpperCase().startsWith("W")) longitude = -longitude;
      b.gps = { latitude, longitude };
      add(b.location, "GPS coordinates", `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
    }

    const altitude = num(t.get(6));
    if (altitude !== null) {
      const below = num(t.get(5)) === 1;
      add(b.location, "Altitude", `${(below ? -altitude : altitude).toFixed(1)} m`);
    }

    const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");
    const hour = num(t.get(7), 0);
    const time = hour === null ? "" : `${pad(hour)}:${pad(num(t.get(7), 1) ?? 0)}:${pad(num(t.get(7), 2) ?? 0)} UTC`;
    add(b.location, "GPS time", [formatDate(text(t.get(0x1d))), time].filter(Boolean).join(" "));

    const direction = num(t.get(0x11));
    if (direction !== null) add(b.location, "Camera direction", `${direction.toFixed(0)}°`);

    if (b.location.length === before && t.size > 0) {
      add(b.other, "GPS block", "present, without coordinates");
    }
  }

  // A second IFD holds a thumbnail, which can still show the picture as it was before cropping.
  const ifd1 = ifd0.next ? readIfd(ifd0.next) : null;
  if (ifd1 && ifd1.entries.size > 0) {
    b.exifTagCount += ifd1.entries.size;
    const size = num(ifd1.entries.get(0x0202));
    add(b.other, "Embedded thumbnail", size ? `${formatBytes(size)} preview image` : "preview image");
  }
}

function noteXmp(bytes: Uint8Array, start: number, length: number, b: Buckets): void {
  if (length <= 0) return;
  const xml = utf8.decode(bytes.subarray(start, start + Math.min(length, 262_144)));
  add(b.other, "XMP packet", `${formatBytes(length)} of XML metadata`);
  const tool = /xmp:CreatorTool(?:="([^"]*)"|>([^<]*)<)/.exec(xml);
  if (tool) add(b.author, "Creator tool", clip(tool[1] ?? tool[2] ?? ""));
  if (!b.gps && /GPSLatitude/.test(xml)) {
    add(b.location, "GPS position", "stored in the XMP packet");
  }
}

// --- JPEG ------------------------------------------------------------------

const XMP_HEADER = "http://ns.adobe.com/xap/1.0/\0";
const XMP_EXTENSION_HEADER = "http://ns.adobe.com/xmp/extension/\0";

/** From inside compressed scan data, returns the offset of the next real marker. */
export function nextMarker(bytes: Uint8Array, from: number): number {
  let i = from;
  for (;;) {
    i = bytes.indexOf(0xff, i);
    if (i === -1 || i + 1 >= bytes.length) return bytes.length;
    const marker = bytes[i + 1];
    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7)) i += 2;
    else if (marker === 0xff) i += 1;
    else return i;
  }
}

function scanJpeg(bytes: Uint8Array, view: DataView, b: Buckets): void {
  const total = bytes.length;
  let pos = 2;
  let iccBytes = 0;
  let appBytes = 0;
  let extendedXmpBytes = 0;
  let ended = false;

  while (pos + 4 <= total) {
    if (bytes[pos] !== 0xff) {
      pos++;
      continue;
    }
    const marker = bytes[pos + 1];
    if (marker === 0xff) {
      pos++;
      continue;
    }
    if (marker === 0xd9) {
      pos += 2;
      ended = true;
      break;
    }
    if (marker <= 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      pos += 2;
      continue;
    }
    const length = view.getUint16(pos + 2);
    if (length < 2 || pos + 2 + length > total) break;
    const at = pos + 4;
    const size = length - 2;

    if (marker === 0xe1) {
      if (latin1(bytes, at, 6) === "Exif\0\0") {
        parseTiff(bytes, view, at + 6, size - 6, b);
      } else if (latin1(bytes, at, XMP_HEADER.length) === XMP_HEADER) {
        noteXmp(bytes, at + XMP_HEADER.length, size - XMP_HEADER.length, b);
      } else if (latin1(bytes, at, XMP_EXTENSION_HEADER.length) === XMP_EXTENSION_HEADER) {
        extendedXmpBytes += size;
      } else {
        appBytes += size;
      }
    } else if (marker === 0xe2) {
      if (latin1(bytes, at, 12) === "ICC_PROFILE\0") iccBytes += size;
      else if (latin1(bytes, at, 4) === "MPF\0") add(b.other, "Multi-picture index", "points to extra images stored in this file");
      else appBytes += size;
    } else if (marker === 0xed) {
      add(b.other, "IPTC / Photoshop data", formatBytes(size));
    } else if (marker === 0xfe) {
      add(b.author, "Comment", clip(utf8.decode(bytes.subarray(at, at + size))));
    } else if (marker >= 0xe3 && marker <= 0xef && marker !== 0xee) {
      appBytes += size;
    }

    pos += 2 + length;
    if (marker === 0xda) pos = nextMarker(bytes, pos);
  }

  if (extendedXmpBytes) add(b.other, "Extended XMP", formatBytes(extendedXmpBytes));
  if (iccBytes) add(b.other, "Color profile (ICC)", formatBytes(iccBytes));
  if (appBytes) add(b.other, "Other app data", formatBytes(appBytes));
  if (ended && total - pos > 64) {
    add(b.other, "Data after the image", `${formatBytes(total - pos)}, often a motion-photo video or depth map`);
  }
}

// --- PNG -------------------------------------------------------------------

function scanPng(bytes: Uint8Array, view: DataView, b: Buckets): void {
  const total = bytes.length;
  let pos = 8;
  while (pos + 12 <= total) {
    const length = view.getUint32(pos);
    const type = latin1(bytes, pos + 4, 4);
    const at = pos + 8;
    if (at + length + 4 > total) break;
    const data = bytes.subarray(at, at + length);

    if (type === "eXIf") {
      parseTiff(bytes, view, at, length, b);
    } else if (type === "tEXt") {
      const nul = data.indexOf(0);
      if (nul > 0) add(b.author, clip(latin1(data, 0, nul), 40), clip(latin1(data, nul + 1, length)));
    } else if (type === "zTXt") {
      const nul = data.indexOf(0);
      if (nul > 0) add(b.author, clip(latin1(data, 0, nul), 40), `compressed text, ${formatBytes(length)}`);
    } else if (type === "iTXt") {
      const nul = data.indexOf(0);
      if (nul > 0) {
        const keyword = latin1(data, 0, nul);
        const compressed = data[nul + 1] === 1;
        const languageEnd = data.indexOf(0, nul + 3);
        const translatedEnd = languageEnd === -1 ? -1 : data.indexOf(0, languageEnd + 1);
        const textStart = translatedEnd === -1 ? length : translatedEnd + 1;
        if (keyword === "XML:com.adobe.xmp") {
          noteXmp(bytes, at + textStart, length - textStart, b);
        } else {
          add(
            b.author,
            clip(keyword, 40),
            compressed ? `compressed text, ${formatBytes(length)}` : clip(utf8.decode(data.subarray(textStart))),
          );
        }
      }
    } else if (type === "tIME" && length >= 7) {
      const pad = (n: number) => String(n).padStart(2, "0");
      add(
        b.dates,
        "Modified",
        `${view.getUint16(at)}-${pad(data[2])}-${pad(data[3])} ${pad(data[4])}:${pad(data[5])}:${pad(data[6])} UTC`,
      );
    } else if (type === "iCCP") {
      const nul = data.indexOf(0);
      add(b.other, "Color profile (ICC)", clip(latin1(data, 0, nul === -1 ? 0 : nul)) || formatBytes(length));
    }

    pos = at + length + 4;
    if (type === "IEND") {
      if (total - pos > 64) add(b.other, "Data after the image", formatBytes(total - pos));
      break;
    }
  }
}

// --- WebP ------------------------------------------------------------------

function scanWebp(bytes: Uint8Array, view: DataView, b: Buckets): void {
  const total = bytes.length;
  let pos = 12;
  while (pos + 8 <= total) {
    const type = latin1(bytes, pos, 4);
    const size = view.getUint32(pos + 4, true);
    const at = pos + 8;
    if (at + size > total) break;

    if (type === "EXIF") {
      const prefixed = latin1(bytes, at, 6) === "Exif\0\0";
      parseTiff(bytes, view, prefixed ? at + 6 : at, prefixed ? size - 6 : size, b);
    } else if (type === "XMP ") {
      noteXmp(bytes, at, size, b);
    } else if (type === "ICCP") {
      add(b.other, "Color profile (ICC)", formatBytes(size));
    }
    pos = at + size + (size & 1);
  }
}

// --- Public API ------------------------------------------------------------

export function scanMetadata(buffer: ArrayBuffer): MetaReport {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const b: Buckets = { location: [], camera: [], dates: [], author: [], other: [], exifTagCount: 0, gps: null };
  const kind = detectKind(bytes);

  try {
    if (kind === "jpeg") scanJpeg(bytes, view, b);
    else if (kind === "png") scanPng(bytes, view, b);
    else if (kind === "webp") scanWebp(bytes, view, b);
  } catch {
    // A damaged file: report whatever was readable up to that point.
  }

  const groups: MetaGroup[] = [
    { title: "Location", fields: b.location },
    { title: "Camera and lens", fields: b.camera },
    { title: "Dates", fields: b.dates },
    { title: "Author, software and notes", fields: b.author },
    { title: "Other embedded data", fields: b.other },
  ].filter((group) => group.fields.length > 0);

  return {
    kind,
    groups,
    fieldCount: groups.reduce((sum, group) => sum + group.fields.length, 0),
    exifTagCount: b.exifTagCount,
    gps: b.gps,
  };
}
