/**
 * Byte-level facts about HEIC/HEIF files: whether a file is one, which colour space its
 * pixels are stored in, and how to describe a decoding failure. Nothing here decodes
 * pixels; that happens in `heic.worker.ts`.
 *
 * HEIF is an ISO base media file: a sequence of boxes, each `size(4) type(4) payload`.
 */

/** Brands that name a HEIF file holding HEVC-coded images, which is what iPhones write. */
const HEVC_BRANDS = new Set(["heic", "heix", "heim", "heis", "hevc", "hevx", "hevm", "hevs"]);
/** Generic HEIF brands. They don't say which codec is inside. */
const HEIF_BRANDS = new Set(["mif1", "msf1"]);
/** AVIF uses the same container, but browsers open it themselves. */
const AVIF_BRANDS = new Set(["avif", "avis"]);

/** How many leading bytes of a file `isHeic` needs. */
export const HEIC_SNIFF_BYTES = 256;

const fourcc = (bytes: Uint8Array, pos: number) => String.fromCharCode(...bytes.subarray(pos, pos + 4));

const viewOf = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/** True for HEIC and HEIF files, judged by the `ftyp` box at the start and not by the file name. */
export function isHeic(bytes: Uint8Array): boolean {
  if (bytes.length < 12 || fourcc(bytes, 4) !== "ftyp") return false;
  const size = viewOf(bytes).getUint32(0);
  const end = Math.min(size >= 16 ? size : bytes.length, bytes.length);
  // The major brand, then the compatible brands. The four bytes between them are a version number.
  const brands = [fourcc(bytes, 8)];
  for (let pos = 16; pos + 4 <= end; pos += 4) brands.push(fourcc(bytes, pos));
  if (brands.some((brand) => AVIF_BRANDS.has(brand))) return false;
  return brands.some((brand) => HEVC_BRANDS.has(brand) || HEIF_BRANDS.has(brand));
}

/**
 * A complete 16 × 16 grey HEIC file, base64-encoded. Asking the browser to show it tells us
 * whether it can open HEIC on its own.
 */
export const HEIC_PROBE =
  "AAAAHGZ0eXBoZWljAAAAAG1pZjFoZWljbWlhZgAAAWhtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAACJpbG9jAAAAAERAAAEAAQAAAAABjAABAAAAAAAAAB4AAAAjaWluZgAAAAAAAQAAABVpbmZlAgAAAAABAABodmMxAAAAAA5waXRtAAAAAAABAAAA6GlwcnAAAADJaXBjbwAAAHVodmNDAQNwAAAAkAAAAAAAHvAA/P34+AAADwNgAAEAGEABDAH//wNwAAADAJAAAAMAAAMAHroCQGEAAQApQgEBA3AAAAMAkAAAAwAAAwAeoCCBBZbqrprm4CGgwIAAAAyAAAADAIRiAAEABkQBwXPBiQAAABRpc3BlAAAAAAAAAEAAAABAAAAAKGNsYXAAAAAQAAAAAQAAABAAAAAB////0AAAAAL////QAAAAAgAAABBwaXhpAAAAAAMICAgAAAAXaXBtYQAAAAAAAAABAAEEgQIEgwAAACZtZGF0AAAAGigBrxkjscDushWeQoCnjogRIJn9QqKOAgN4";

// --- Colour space ----------------------------------------------------------

export type HeicColorSpace = "srgb" | "display-p3";

type Box = { type: string; start: number; end: number };

/** The boxes that sit side by side between `from` and `to`. `start` and `end` bound each payload. */
function readBoxes(bytes: Uint8Array, from: number, to: number): Box[] {
  const view = viewOf(bytes);
  const found: Box[] = [];
  let pos = from;
  while (pos + 8 <= to) {
    let size = view.getUint32(pos);
    let header = 8;
    if (size === 1) {
      if (pos + 16 > to) break;
      size = Number(view.getBigUint64(pos + 8));
      header = 16;
    } else if (size === 0) {
      size = to - pos;
    }
    if (size < header || pos + size > to) break;
    found.push({ type: fourcc(bytes, pos + 4), start: pos + header, end: pos + size });
    pos += size;
  }
  return found;
}

/** Where each colorant of Display P3 lands in an ICC profile (XYZ, adapted to D50). */
const P3_COLORANTS: Record<string, [number, number, number]> = {
  rXYZ: [0.5151, 0.2412, -0.0011],
  gXYZ: [0.292, 0.6922, 0.0419],
  bXYZ: [0.1571, 0.0666, 0.7841],
};

function iccIsDisplayP3(bytes: Uint8Array, start: number, end: number): boolean {
  const view = viewOf(bytes);
  if (end - start < 132) return false;
  const count = view.getUint32(start + 128);
  let matched = 0;
  for (let i = 0; i < count; i++) {
    const entry = start + 132 + i * 12;
    if (entry + 12 > end) return false;
    const expected = P3_COLORANTS[fourcc(bytes, entry)];
    if (!expected) continue;
    // An XYZ tag: "XYZ ", four reserved bytes, then three 16.16 fixed-point numbers.
    const tag = start + view.getUint32(entry + 4);
    if (tag + 20 > end) return false;
    for (let axis = 0; axis < 3; axis++) {
      if (Math.abs(view.getInt32(tag + 8 + axis * 4) / 65536 - expected[axis]) > 0.02) return false;
    }
    matched++;
  }
  return matched === 3;
}

/** `nclx` colour primaries 12 is P3 with a D65 white point. Transfer 16 and 18 are HDR curves. */
function nclxIsDisplayP3(bytes: Uint8Array, start: number, end: number): boolean {
  if (end - start < 4) return false;
  const view = viewOf(bytes);
  const transfer = view.getUint16(start + 2);
  return view.getUint16(start) === 12 && transfer !== 16 && transfer !== 18;
}

/**
 * The colour space of the file's main image. iPhones store photos in Display P3, and the
 * decoder hands back those numbers untouched, so the caller has to know what they mean.
 * Anything that isn't clearly Display P3 is reported as sRGB.
 */
export function heicColorSpace(bytes: Uint8Array): HeicColorSpace {
  try {
    const view = viewOf(bytes);
    const meta = readBoxes(bytes, 0, bytes.length).find((box) => box.type === "meta");
    if (!meta) return "srgb";
    // `meta`, `pitm` and `ipma` start with a version byte and three flag bytes.
    const inMeta = readBoxes(bytes, meta.start + 4, meta.end);
    const pitm = inMeta.find((box) => box.type === "pitm");
    const iprp = inMeta.find((box) => box.type === "iprp");
    if (!pitm || !iprp) return "srgb";
    const primary = bytes[pitm.start] === 0 ? view.getUint16(pitm.start + 4) : view.getUint32(pitm.start + 4);

    const inIprp = readBoxes(bytes, iprp.start, iprp.end);
    const ipco = inIprp.find((box) => box.type === "ipco");
    const ipma = inIprp.find((box) => box.type === "ipma");
    if (!ipco || !ipma) return "srgb";
    const properties = readBoxes(bytes, ipco.start, ipco.end);

    // `ipma` lists, for each item, the 1-based positions of its properties inside `ipco`.
    const wideId = bytes[ipma.start] >= 1;
    const wideIndex = (bytes[ipma.start + 3] & 1) === 1;
    let pos = ipma.start + 8;
    for (let entries = view.getUint32(ipma.start + 4); entries > 0 && pos < ipma.end; entries--) {
      const item = wideId ? view.getUint32(pos) : view.getUint16(pos);
      pos += wideId ? 4 : 2;
      const count = bytes[pos++];
      const indexes: number[] = [];
      for (let i = 0; i < count; i++) {
        indexes.push(wideIndex ? view.getUint16(pos) & 0x7fff : bytes[pos] & 0x7f);
        pos += wideIndex ? 2 : 1;
      }
      if (item !== primary) continue;

      const colr = indexes.map((index) => properties[index - 1]).filter((box) => box?.type === "colr");
      // An ICC profile wins over `nclx` numbers when an image carries both.
      const kindOf = (box: Box) => fourcc(bytes, box.start);
      const icc = colr.find((box) => kindOf(box) === "prof" || kindOf(box) === "rICC");
      if (icc) return iccIsDisplayP3(bytes, icc.start + 4, icc.end) ? "display-p3" : "srgb";
      const nclx = colr.find((box) => kindOf(box) === "nclx");
      return nclx && nclxIsDisplayP3(bytes, nclx.start + 4, nclx.end) ? "display-p3" : "srgb";
    }
  } catch {
    // A damaged file: reading past the end throws. The decoder reports what is wrong with it.
  }
  return "srgb";
}

// --- Failures --------------------------------------------------------------

export type HeicFailure = "load" | "damaged" | "unsupported" | "memory";

export const HEIC_FAILURE_MESSAGE: Record<HeicFailure, string> = {
  load: "The HEIC decoder couldn't be loaded. Check your connection, reload the page and try again.",
  damaged: "This HEIC file is damaged or incomplete, so it can't be read.",
  unsupported: "This HEIC file uses a format this converter can't decode.",
  memory: "This HEIC file couldn't be decoded. It may be too large for this browser's memory.",
};

/** Sorts a libheif error code (`heif_error_code`) into a failure the user can act on. */
export function heicFailure(code: number): HeicFailure {
  // 3: unsupported file type, 4: unsupported feature (a codec or image type libheif lacks).
  if (code === 3 || code === 4) return "unsupported";
  // 6: memory allocation error.
  if (code === 6) return "memory";
  return "damaged";
}

// --- Messages between the page and the decoder worker -----------------------

export type HeicRequest = { id: number; file: ArrayBuffer };

export type HeicReply =
  | { id: number; width: number; height: number; pixels: ArrayBuffer }
  | { id: number; failure: HeicFailure };
