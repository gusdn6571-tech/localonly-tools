/**
 * Web worker that turns HEIC/HEIF bytes into RGBA pixels with libheif (WebAssembly).
 *
 * It runs off the main thread because a 12-megapixel photo takes a second or more to decode,
 * and because this libheif build starts up synchronously, which browsers only allow in a worker.
 * The file arrives by `postMessage` from the page and the pixels go back the same way: nothing
 * here talks to the network except the one request for the decoder itself, from this site.
 */
import createLibheif from "libheif-js/libheif-wasm/libheif.js";
import { heicFailure, type HeicFailure, type HeicReply, type HeicRequest } from "./heic.ts";

const WASM_URL = new URL("libheif-js/libheif-wasm/libheif.wasm", import.meta.url);

type Libheif = ReturnType<typeof createLibheif>;

/** What `heif_js_decode_image2` returns when it succeeds. `data` is a view into the decoder's memory. */
type DecodedImage = {
  image: Parameters<Libheif["heif_image_release"]>[0];
  channels: { id: unknown; width: number; height: number; stride: number; data: Uint8Array }[];
};

class DecodeError extends Error {
  failure: HeicFailure;
  constructor(failure: HeicFailure) {
    super(failure);
    this.failure = failure;
  }
}

/**
 * A decoder's memory grows to fit the largest photo it has seen and never shrinks: about 96 MB
 * for a 12-megapixel photo, 260 MB for a 48-megapixel one. Past this size the decoder is
 * replaced after use, which frees that memory. Ordinary photos stay below it.
 */
const RECYCLE_ABOVE_BYTES = 192 * 1024 * 1024;

let compiled: Promise<WebAssembly.Module> | null = null;
let libheif: Libheif | null = null;

/** Downloads and compiles the decoder once. A failed attempt is forgotten, so the next file retries. */
function compile(): Promise<WebAssembly.Module> {
  compiled ??= fetch(WASM_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.arrayBuffer();
    })
    .then((bytes) => WebAssembly.compile(bytes))
    .catch((error) => {
      compiled = null;
      throw error;
    });
  return compiled;
}

async function load(): Promise<Libheif> {
  if (libheif) return libheif;
  let module: WebAssembly.Module;
  try {
    module = await compile();
  } catch {
    throw new DecodeError("load");
  }
  // Keeping the compiled module means a fresh decoder can be started later without the network.
  try {
    libheif = createLibheif({
      instantiateWasm: (imports: WebAssembly.Imports, receive: (instance: WebAssembly.Instance) => unknown) =>
        receive(new WebAssembly.Instance(module, imports)),
    });
  } catch {
    throw new DecodeError("load");
  }
  return libheif;
}

async function decode(file: ArrayBuffer): Promise<{ width: number; height: number; pixels: ArrayBuffer }> {
  const heif = await load();
  const ok = heif.heif_error_code.heif_error_Ok.value;
  const context = heif.heif_context_alloc();
  try {
    const read = heif.heif_context_read_from_memory(context, new Uint8Array(file));
    if (read.code.value !== ok) throw new DecodeError(heicFailure(read.code.value));

    // A file can hold several pictures (a thumbnail, a depth map, burst frames). The primary one is the photo.
    const handle = heif.heif_js_context_get_primary_image_handle(context);
    if (!handle || handle.code) throw new DecodeError(heicFailure(handle?.code?.value ?? 2));
    try {
      // Rotation and mirroring stored in the file are applied by libheif, so the pixels come out upright.
      const decoded = await heif.heif_js_decode_image2(
        handle,
        heif.heif_colorspace.heif_colorspace_RGB,
        heif.heif_chroma.heif_chroma_interleaved_RGBA,
      );
      if (!decoded || decoded.code) throw new DecodeError(heicFailure(decoded?.code?.value ?? 2));
      const image = decoded as DecodedImage;
      try {
        // A tile that can't be decoded (the usual result of a cut-off download) is left blank and
        // only noted as a warning. Half a photo is not a conversion, so treat it as a damaged file.
        const pointer = (image.image as { $$?: { ptr?: unknown } }).$$?.ptr;
        if (typeof pointer === "number" && heif._heif_image_get_decoding_warnings(pointer, 0, 0, 0) > 0) {
          throw new DecodeError("damaged");
        }
        const channel = image.channels.find((c) => c.id === heif.heif_channel.heif_channel_interleaved);
        if (!channel || !channel.width || !channel.height) throw new DecodeError("damaged");
        const { width, height, stride, data } = channel;
        const row = width * 4;
        const pixels = new Uint8ClampedArray(row * height);
        if (stride === row) pixels.set(data.subarray(0, pixels.length));
        else for (let y = 0; y < height; y++) pixels.set(data.subarray(y * stride, y * stride + row), y * row);
        return { width, height, pixels: pixels.buffer };
      } finally {
        heif.heif_image_release(image.image);
      }
    } finally {
      heif.heif_image_handle_release(handle);
    }
  } finally {
    heif.heif_context_free(context);
    if (heif.HEAPU8.byteLength > RECYCLE_ABOVE_BYTES && libheif === heif) libheif = null;
  }
}

async function answer({ id, file }: HeicRequest): Promise<void> {
  let reply: HeicReply;
  try {
    reply = { id, ...(await decode(file)) };
  } catch (error) {
    if (error instanceof DecodeError) {
      reply = { id, failure: error.failure };
    } else {
      // The decoder itself crashed, most often by running out of memory. It can't be trusted
      // after that, so the next file gets a fresh one.
      libheif = null;
      reply = { id, failure: "memory" };
    }
  }
  postMessage(reply, { transfer: "pixels" in reply ? [reply.pixels] : [] });
}

// One file at a time: the decoder keeps a single block of memory.
let queue: Promise<void> = Promise.resolve();
addEventListener("message", (event: MessageEvent<HeicRequest>) => {
  queue = queue.then(() => answer(event.data));
});

// Start fetching the decoder as soon as the worker exists, so it is ready before the first file
// and still there if the connection drops.
load().catch(() => {});
