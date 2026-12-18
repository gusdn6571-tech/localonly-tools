/**
 * Removes everything that isn't needed to display an image from JPEG, PNG and WebP bytes,
 * without touching the compressed pixels.
 *
 * Re-encoding through a canvas already drops the original file's metadata, but browsers add
 * some of their own to what they write (Chromium embeds an ICC colour profile in JPEGs, for
 * example). Running the result through this makes "no metadata" true in every browser.
 */
import { detectKind, nextMarker } from "./exif.ts";

function concat(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

const text = (bytes: Uint8Array, start: number, length: number) =>
  String.fromCharCode(...bytes.subarray(start, start + length));

/** Keeps JFIF, the Adobe colour-transform marker and the image tables; drops other APPn and comments. */
function stripJpeg(bytes: Uint8Array): Uint8Array {
  const total = bytes.length;
  const parts: Uint8Array[] = [bytes.subarray(0, 2)];
  let pos = 2;

  while (pos + 4 <= total) {
    if (bytes[pos] !== 0xff) return bytes;
    const marker = bytes[pos + 1];

    if (marker === 0xda) {
      // Compressed data starts here. Copy through to the end-of-image marker and stop,
      // which also drops anything stored after the picture.
      let end = pos;
      while (end + 4 <= total && bytes[end + 1] !== 0xd9) {
        const scanMarker = bytes[end + 1];
        end += 2 + ((bytes[end + 2] << 8) | bytes[end + 3]);
        if (scanMarker === 0xda) end = nextMarker(bytes, end);
      }
      parts.push(bytes.subarray(pos, Math.min(end + 2, total)));
      return concat(parts);
    }

    const length = (bytes[pos + 2] << 8) | bytes[pos + 3];
    if (length < 2 || pos + 2 + length > total) return bytes;
    const isMetadata = (marker >= 0xe1 && marker <= 0xef && marker !== 0xee) || marker === 0xfe;
    if (!isMetadata) parts.push(bytes.subarray(pos, pos + 2 + length));
    pos += 2 + length;
  }
  return bytes;
}

/** Image data, palette, transparency and the chunks that only affect how colours are shown. */
const PNG_KEEP = new Set(["IHDR", "PLTE", "tRNS", "IDAT", "IEND", "sRGB", "gAMA", "cHRM", "sBIT"]);

function stripPng(bytes: Uint8Array): Uint8Array {
  const total = bytes.length;
  const parts: Uint8Array[] = [bytes.subarray(0, 8)];
  let pos = 8;
  while (pos + 12 <= total) {
    const length = ((bytes[pos] << 24) | (bytes[pos + 1] << 16) | (bytes[pos + 2] << 8) | bytes[pos + 3]) >>> 0;
    const type = text(bytes, pos + 4, 4);
    const end = pos + 12 + length;
    if (end > total) return bytes;
    if (PNG_KEEP.has(type)) parts.push(bytes.subarray(pos, end));
    pos = end;
    if (type === "IEND") return concat(parts);
  }
  return bytes;
}

const WEBP_DROP = new Set(["EXIF", "XMP ", "ICCP"]);
/** Bits in the VP8X header that announce an ICC profile, EXIF and XMP. */
const WEBP_METADATA_FLAGS = 0x20 | 0x08 | 0x04;

function stripWebp(bytes: Uint8Array): Uint8Array {
  const total = bytes.length;
  const parts: Uint8Array[] = [];
  let pos = 12;
  let dropped = false;
  while (pos + 8 <= total) {
    const type = text(bytes, pos, 4);
    const size = (bytes[pos + 4] | (bytes[pos + 5] << 8) | (bytes[pos + 6] << 16) | (bytes[pos + 7] << 24)) >>> 0;
    const end = pos + 8 + size + (size & 1);
    if (pos + 8 + size > total) return bytes;
    if (WEBP_DROP.has(type)) {
      dropped = true;
    } else {
      const chunk = bytes.slice(pos, Math.min(end, total));
      if (type === "VP8X" && size >= 1) chunk[8] &= ~WEBP_METADATA_FLAGS;
      parts.push(chunk);
    }
    pos = end;
  }
  if (!dropped) return bytes;

  const body = concat(parts);
  const header = new Uint8Array(12);
  header.set(bytes.subarray(0, 12));
  new DataView(header.buffer).setUint32(4, body.length + 4, true);
  return concat([header, body]);
}

/** Returns the same bytes if there is nothing to remove or the file isn't a known image type. */
export function stripAncillaryData(bytes: Uint8Array): Uint8Array {
  switch (detectKind(bytes)) {
    case "jpeg":
      return stripJpeg(bytes);
    case "png":
      return stripPng(bytes);
    case "webp":
      return stripWebp(bytes);
    default:
      return bytes;
  }
}
