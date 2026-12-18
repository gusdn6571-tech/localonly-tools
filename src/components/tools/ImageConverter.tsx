"use client";

import JSZip from "jszip";
import { useEffect, useRef, useState } from "react";
import { Dropzone } from "@/components/Dropzone";
import { CloseIcon, DownloadIcon } from "@/components/icons";
import { downloadBlob, formatBytes, sizeChange, splitName, uniqueName } from "@/lib/files";
import { decodeHeic, preloadHeicDecoder } from "@/lib/heic-decode";
import { OUTPUT_EXTENSION, OUTPUT_LABEL, reencodeImage, type OutputType } from "@/lib/image";

type Converted = {
  /** The settings this result was made with. A result made with other settings is stale. */
  key: string;
  blob: Blob;
  name: string;
  width: number;
  height: number;
};

type Item = {
  id: string;
  file: File;
  result?: Converted;
  error?: { key: string; message: string };
};

const FORMATS: OutputType[] = ["image/webp", "image/jpeg", "image/png"];

let nextId = 0;

/** The starting format and quality can be set by a task page such as /heic-to-jpg. */
export function ImageConverter({
  initialType = "image/webp",
  initialQuality = 80,
}: {
  initialType?: OutputType;
  initialQuality?: number;
}) {
  const [items, setItems] = useState<Item[]>([]);
  const [type, setType] = useState<OutputType>(initialType);
  const [quality, setQuality] = useState(initialQuality);
  const [maxSide, setMaxSide] = useState("");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [zipping, setZipping] = useState(false);
  const run = useRef(0);

  // Fetched up front, not on the first HEIC file, so the tool keeps working offline.
  useEffect(() => {
    void preloadHeicDecoder();
  }, []);

  const lossless = type === "image/png";
  const side = Number.parseInt(maxSide, 10);
  const maxSidePx = Number.isFinite(side) && side > 0 ? side : undefined;
  const key = `${type}|${lossless ? "" : quality}|${maxSidePx ?? ""}`;

  const fresh = items.filter((item) => item.result?.key === key);
  const pending = items.filter((item) => item.result?.key !== key && item.error?.key !== key);
  const busy = progress !== null;

  const addFiles = (files: File[]) =>
    setItems((current) => [...current, ...files.map((file) => ({ id: `img-${nextId++}`, file }))]);

  const convert = async () => {
    const id = ++run.current;
    const todo = pending;
    setProgress({ done: 0, total: todo.length });

    for (let i = 0; i < todo.length; i++) {
      const item = todo[i];
      let change: Partial<Item>;
      try {
        const result = await reencodeImage(item.file, {
          type,
          quality: lossless ? undefined : quality / 100,
          maxSide: maxSidePx,
          fallbackDecoder: decodeHeic,
        });
        if (result.type !== type) {
          throw new Error(`This browser can't write ${OUTPUT_LABEL[type]} files. Try Chrome, Edge or Firefox, or pick another format.`);
        }
        change = {
          error: undefined,
          result: {
            key,
            blob: result.blob,
            name: `${splitName(item.file.name).base}.${OUTPUT_EXTENSION[type]}`,
            width: result.width,
            height: result.height,
          },
        };
      } catch (error) {
        change = { error: { key, message: error instanceof Error ? error.message : "Couldn't convert this file." } };
      }
      // Stop quietly if the list was cleared or another run started in the meantime.
      if (run.current !== id) return;
      setItems((current) => current.map((other) => (other.id === item.id ? { ...other, ...change } : other)));
      setProgress({ done: i + 1, total: todo.length });
    }
    if (run.current === id) setProgress(null);
  };

  /** Abandons a conversion in progress: its results would be for settings that no longer apply. */
  const cancelRun = () => {
    run.current++;
    setProgress(null);
  };

  const clear = () => {
    cancelRun();
    setItems([]);
  };

  const downloadZip = async () => {
    setZipping(true);
    try {
      const zip = new JSZip();
      const names = new Set<string>();
      for (const item of fresh) zip.file(uniqueName(names, item.result!.name), item.result!.blob);
      // Images are already compressed; storing them as-is keeps the ZIP step instant.
      downloadBlob(await zip.generateAsync({ type: "blob", compression: "STORE" }), `converted-${OUTPUT_EXTENSION[type]}.zip`);
    } finally {
      setZipping(false);
    }
  };

  const before = fresh.reduce((sum, item) => sum + item.file.size, 0);
  const after = fresh.reduce((sum, item) => sum + item.result!.blob.size, 0);

  return (
    <div className="space-y-5">
      <Dropzone
        accept="image/*,.heic,.heif"
        onFiles={addFiles}
        compact={items.length > 0}
        title={items.length > 0 ? "Drop more images, or" : "Drop images here"}
        hint="JPG, PNG, WebP, iPhone HEIC photos and any other image your browser can open. Batches are fine."
        buttonLabel={items.length > 0 ? "Add images" : "Choose images"}
      />

      <div className="panel grid gap-x-8 gap-y-5 p-4 sm:grid-cols-[auto_1fr_auto] sm:items-end sm:p-5">
        <div>
          <p className="mb-1.5 text-sm font-semibold" id="format-label">
            Convert to
          </p>
          <div className="segmented" role="group" aria-labelledby="format-label">
            {FORMATS.map((format) => (
              <button
                key={format}
                type="button"
                aria-pressed={type === format}
                onClick={() => {
                  cancelRun();
                  setType(format);
                }}
              >
                {OUTPUT_LABEL[format]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="quality" className="mb-1.5 flex justify-between text-sm font-semibold">
            <span>Quality</span>
            <span className="font-normal text-muted">{lossless ? "PNG is lossless" : quality}</span>
          </label>
          <input
            id="quality"
            type="range"
            min={10}
            max={100}
            step={1}
            value={quality}
            disabled={lossless}
            onChange={(event) => {
              cancelRun();
              setQuality(Number(event.target.value));
            }}
            className="block h-9 w-full disabled:opacity-40"
          />
        </div>

        <div>
          <label htmlFor="max-side" className="mb-1.5 block text-sm font-semibold">
            Longest side, in pixels
          </label>
          <input
            id="max-side"
            inputMode="numeric"
            placeholder="Keep original size"
            value={maxSide}
            onChange={(event) => {
              cancelRun();
              setMaxSide(event.target.value.replace(/\D/g, "").slice(0, 5));
            }}
            className="field w-full sm:w-44"
          />
        </div>
      </div>

      {items.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted" aria-live="polite">
              {busy
                ? `Converting ${Math.min(progress.done + 1, progress.total)} of ${progress.total}…`
                : fresh.length > 0
                  ? `${fresh.length} converted: ${formatBytes(before)} to ${formatBytes(after)} (${sizeChange(before, after)})`
                  : `${items.length} ${items.length === 1 ? "image" : "images"} ready to convert`}
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-quiet" onClick={clear}>
                Clear all
              </button>
              {pending.length > 0 && (
                <button type="button" className="btn btn-primary" onClick={convert} disabled={busy}>
                  Convert {pending.length} {pending.length === 1 ? "image" : "images"} to {OUTPUT_LABEL[type]}
                </button>
              )}
              {pending.length === 0 && fresh.length > 1 && (
                <button type="button" className="btn btn-primary" onClick={downloadZip} disabled={zipping}>
                  <DownloadIcon />
                  {zipping ? "Building ZIP…" : `Download all ${fresh.length} as ZIP`}
                </button>
              )}
            </div>
          </div>

          <ul className="panel divide-y divide-line">
            {items.map((item) => {
              const result = item.result?.key === key ? item.result : undefined;
              const error = item.error?.key === key ? item.error.message : undefined;
              return (
                <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="truncate font-medium" title={item.file.name}>
                      {item.file.name}
                    </p>
                    {error ? (
                      <p className="text-sm font-medium text-danger">{error}</p>
                    ) : result ? (
                      <p className="text-sm text-muted">
                        {formatBytes(item.file.size)} to{" "}
                        <span className="font-semibold text-ink">{formatBytes(result.blob.size)}</span>,{" "}
                        <span className={result.blob.size <= item.file.size ? "text-seal" : "text-warn"}>
                          {sizeChange(item.file.size, result.blob.size)}
                        </span>
                        , {result.width} × {result.height}
                      </p>
                    ) : (
                      <p className="text-sm text-muted">{formatBytes(item.file.size)}</p>
                    )}
                  </div>
                  {result && (
                    <button type="button" className="btn" onClick={() => downloadBlob(result.blob, result.name)}>
                      <DownloadIcon />
                      Download {OUTPUT_LABEL[type]}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-quiet btn-icon"
                    onClick={() => setItems((current) => current.filter((other) => other.id !== item.id))}
                    aria-label={`Remove ${item.file.name}`}
                  >
                    <CloseIcon />
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
