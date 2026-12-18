import { stripAncillaryData } from "./strip.ts";

export type OutputType = "image/jpeg" | "image/png" | "image/webp";

export const OUTPUT_EXTENSION: Record<OutputType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const OUTPUT_LABEL: Record<OutputType, string> = {
  "image/jpeg": "JPG",
  "image/png": "PNG",
  "image/webp": "WebP",
};

export type Decoded = {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
};

/**
 * Reads a format the browser can't. Resolves to null if the file isn't one it handles, and
 * rejects with a message for the user if it is but can't be read.
 */
export type FallbackDecoder = (blob: Blob) => Promise<Decoded | null>;

async function decode(blob: Blob, fallback?: FallbackDecoder): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      // "from-image" bakes the EXIF rotation into the pixels, so the result looks right
      // after the orientation tag is gone.
      const bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
    } catch {
      // Some formats (SVG, or HEIC in Safari) only decode through an <img> element.
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.decoding = "async";
    image.src = url;
    await image.decode();
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    };
  } catch {
    URL.revokeObjectURL(url);
  }
  // The browser's own decoders come first, so a format it already knows costs nothing extra.
  const decoded = await fallback?.(blob);
  if (decoded) return decoded;
  throw new Error("This browser can't read that file as an image.");
}

export type EncodeOptions = {
  type: OutputType;
  /** 0 to 1. Ignored for PNG, which is lossless. */
  quality?: number;
  /** Scale down so the longest side is at most this many pixels. */
  maxSide?: number;
  /** Tried when the browser can't decode the file on its own. */
  fallbackDecoder?: FallbackDecoder;
};

export type EncodeResult = {
  blob: Blob;
  width: number;
  height: number;
  /** What the browser actually wrote. Differs from the request if it can't encode that format. */
  type: OutputType;
};

/**
 * Decodes an image and writes a brand-new file from its pixels. Because only pixels are
 * carried over, the result has no EXIF, GPS, XMP, comments, colour profile or thumbnails.
 */
export async function reencodeImage(input: Blob, options: EncodeOptions): Promise<EncodeResult> {
  const decoded = await decode(input, options.fallbackDecoder);
  try {
    let { width, height } = decoded;
    if (!width || !height) throw new Error("That image has no pixel size, so it can't be re-encoded.");

    const longest = Math.max(width, height);
    if (options.maxSide && longest > options.maxSide) {
      const scale = options.maxSide / longest;
      width = Math.max(1, Math.round(width * scale));
      height = Math.max(1, Math.round(height * scale));
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser couldn't open a canvas for the image.");

    if (options.type === "image/jpeg") {
      // JPEG has no transparency; without this, transparent areas would turn black.
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);
    }
    context.imageSmoothingQuality = "high";
    context.drawImage(decoded.source, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, options.type, options.quality),
    );
    canvas.width = 0;
    canvas.height = 0;
    if (!blob) throw new Error("The image is too large for this browser to re-encode.");

    const written = (blob.type in OUTPUT_EXTENSION ? blob.type : "image/png") as OutputType;
    // Browsers add a little of their own (Chromium writes an ICC profile into JPEGs). Remove it,
    // so the file holds pixels and nothing else.
    const bytes = stripAncillaryData(new Uint8Array(await blob.arrayBuffer()));
    return { blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: written }), width, height, type: written };
  } finally {
    decoded.release();
  }
}
