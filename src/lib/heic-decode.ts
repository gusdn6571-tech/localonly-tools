/**
 * HEIC/HEIF decoding for browsers that can't open those files themselves (Chromium, Firefox).
 * The work is done by `heic.worker.ts`; this is the page's side of it.
 */
import {
  HEIC_FAILURE_MESSAGE,
  HEIC_PROBE,
  HEIC_SNIFF_BYTES,
  heicColorSpace,
  isHeic,
  type HeicColorSpace,
  type HeicReply,
  type HeicRequest,
} from "./heic.ts";
import type { Decoded, FallbackDecoder } from "./image.ts";

type Waiting = { resolve: (reply: HeicReply) => void; reject: (error: Error) => void };

let worker: Worker | null = null;
let nextId = 0;
const waiting = new Map<number, Waiting>();

function startWorker(): Worker {
  if (worker) return worker;
  const started = new Worker(new URL("./heic.worker.ts", import.meta.url));
  started.onmessage = (event: MessageEvent<HeicReply>) => {
    waiting.get(event.data.id)?.resolve(event.data);
    waiting.delete(event.data.id);
  };
  // The worker's own script didn't load (offline) or it died. Drop it so the next file starts another.
  started.onerror = () => {
    started.terminate();
    if (worker === started) worker = null;
    for (const { reject } of waiting.values()) reject(new Error(HEIC_FAILURE_MESSAGE.load));
    waiting.clear();
  };
  worker = started;
  return started;
}

function request(file: ArrayBuffer): Promise<HeicReply> {
  return new Promise((resolve, reject) => {
    const message: HeicRequest = { id: nextId++, file };
    waiting.set(message.id, { resolve, reject });
    try {
      startWorker().postMessage(message, [file]);
    } catch {
      waiting.delete(message.id);
      reject(new Error(HEIC_FAILURE_MESSAGE.load));
    }
  });
}

function toImageData(pixels: ArrayBuffer, width: number, height: number, colorSpace: HeicColorSpace): ImageData {
  const data = new Uint8ClampedArray(pixels);
  if (colorSpace !== "srgb") {
    try {
      // Tagging the pixels lets the canvas convert them to sRGB when it draws them.
      return new ImageData(data, width, height, { colorSpace });
    } catch {
      // A browser without wide-gamut canvas support: colours come out slightly muted.
    }
  }
  return new ImageData(data, width, height);
}

/**
 * Decodes a HEIC/HEIF file. Resolves to null for any other kind of file, and rejects with a
 * message for the user if the file is HEIC but can't be read.
 */
export const decodeHeic: FallbackDecoder = async (blob): Promise<Decoded | null> => {
  const head = new Uint8Array(await blob.slice(0, HEIC_SNIFF_BYTES).arrayBuffer());
  if (!isHeic(head)) return null;

  const file = await blob.arrayBuffer();
  // Read before the bytes are handed over to the worker.
  const colorSpace = heicColorSpace(new Uint8Array(file));
  const reply = await request(file);
  if ("failure" in reply) throw new Error(HEIC_FAILURE_MESSAGE[reply.failure]);

  const bitmap = await createImageBitmap(toImageData(reply.pixels, reply.width, reply.height, colorSpace));
  return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
};

let nativeSupport: Promise<boolean> | null = null;

/** True in browsers that decode HEIC without help (Safari 17 and later). */
function browserReadsHeic(): Promise<boolean> {
  nativeSupport ??= (async () => {
    try {
      const image = new Image();
      image.src = `data:image/heic;base64,${HEIC_PROBE}`;
      await image.decode();
      return image.naturalWidth > 0;
    } catch {
      return false;
    }
  })();
  return nativeSupport;
}

/**
 * Fetches the decoder ahead of time where it will be needed, so HEIC files still convert
 * after the connection drops. Safe to call more than once.
 */
export async function preloadHeicDecoder(): Promise<void> {
  if (await browserReadsHeic()) return;
  try {
    startWorker();
  } catch {
    // No worker support: HEIC files will report that the decoder couldn't be loaded.
  }
}
