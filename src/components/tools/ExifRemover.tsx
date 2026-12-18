"use client";

import JSZip from "jszip";
import { useEffect, useRef, useState } from "react";
import { Dropzone } from "@/components/Dropzone";
import { CheckIcon, CloseIcon, DownloadIcon } from "@/components/icons";
import { scanMetadata, type ImageKind, type MetaReport } from "@/lib/exif";
import { downloadBlob, formatBytes, splitName, uniqueName } from "@/lib/files";
import { OUTPUT_EXTENSION, OUTPUT_LABEL, reencodeImage, type OutputType } from "@/lib/image";

type CleanCopy = {
  blob: Blob;
  name: string;
  /** True when a second scan of the new file found no metadata at all. */
  verified: boolean;
  note?: string;
};

type Item = {
  id: string;
  file: File;
  previewUrl: string;
  status: "working" | "done" | "error";
  report?: MetaReport;
  clean?: CleanCopy;
  error?: string;
};

const OUTPUT_FOR: Partial<Record<ImageKind, OutputType>> = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

/** High enough that re-encoding is not visible, without inflating the file. */
const QUALITY = 0.92;

let nextId = 0;

async function cleanFile(file: File): Promise<{ report: MetaReport; clean: CleanCopy }> {
  const report = scanMetadata(await file.arrayBuffer());
  const type = OUTPUT_FOR[report.kind];
  if (!type) throw new Error("Not a JPG, PNG or WebP image.");

  const result = await reencodeImage(file, { type, quality: QUALITY });
  const after = scanMetadata(await result.blob.arrayBuffer());
  const { base } = splitName(file.name);
  return {
    report,
    clean: {
      blob: result.blob,
      name: `${base}-clean.${OUTPUT_EXTENSION[result.type]}`,
      verified: after.fieldCount === 0 && after.exifTagCount === 0,
      note:
        result.type === type
          ? undefined
          : `Saved as ${OUTPUT_LABEL[result.type]} because this browser can't write ${OUTPUT_LABEL[type]} files.`,
    },
  };
}

function headline(report: MetaReport): { text: string; tone: "warn" | "plain" | "ok" } {
  const count = (n: number) => `${n} ${n === 1 ? "hidden detail" : "hidden details"}`;
  if (report.gps) {
    const others = report.fieldCount - 1;
    return { text: others > 0 ? `GPS location and ${count(others)} found` : "GPS location found", tone: "warn" };
  }
  if (report.fieldCount > 0) return { text: `${count(report.fieldCount)} found`, tone: "plain" };
  return { text: "No hidden data found", tone: "ok" };
}

export function ExifRemover() {
  const [items, setItems] = useState<Item[]>([]);
  const [zipping, setZipping] = useState(false);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const urls = useRef(new Set<string>());

  useEffect(() => {
    const created = urls.current;
    return () => created.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const patch = (id: string, change: Partial<Item>) =>
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...change } : item)));

  const addFiles = (files: File[]) => {
    const added: Item[] = files.map((file) => {
      const previewUrl = URL.createObjectURL(file);
      urls.current.add(previewUrl);
      return { id: `exif-${nextId++}`, file, previewUrl, status: "working" };
    });
    setItems((current) => [...current, ...added]);

    // One image at a time keeps memory use flat, even for a large batch.
    for (const item of added) {
      queue.current = queue.current.then(async () => {
        try {
          const { report, clean } = await cleanFile(item.file);
          patch(item.id, { status: "done", report, clean });
        } catch (error) {
          patch(item.id, { status: "error", error: error instanceof Error ? error.message : "Couldn't read this file." });
        }
      });
    }
  };

  const remove = (item: Item) => {
    URL.revokeObjectURL(item.previewUrl);
    urls.current.delete(item.previewUrl);
    setItems((current) => current.filter((other) => other.id !== item.id));
  };

  const clear = () => {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current.clear();
    setItems([]);
  };

  const done = items.filter((item) => item.clean);
  const working = items.some((item) => item.status === "working");

  const downloadAll = async () => {
    setZipping(true);
    try {
      const zip = new JSZip();
      const names = new Set<string>();
      for (const item of done) zip.file(uniqueName(names, item.clean!.name), item.clean!.blob);
      downloadBlob(await zip.generateAsync({ type: "blob", compression: "STORE" }), "clean-images.zip");
    } finally {
      setZipping(false);
    }
  };

  return (
    <div className="space-y-5">
      <Dropzone
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        onFiles={addFiles}
        compact={items.length > 0}
        title={items.length > 0 ? "Drop more images, or" : "Drop photos here"}
        hint="JPG, PNG or WebP. Add as many as you like; they are read on this device only."
        buttonLabel={items.length > 0 ? "Add images" : "Choose images"}
      />

      {items.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted" aria-live="polite">
              {working
                ? `Cleaning ${items.length - done.length} of ${items.length}…`
                : `${done.length} clean ${done.length === 1 ? "copy" : "copies"} ready`}
            </p>
            <div className="flex gap-2">
              <button type="button" className="btn btn-quiet" onClick={clear}>
                Clear all
              </button>
              {done.length > 1 && (
                <button type="button" className="btn btn-primary" onClick={downloadAll} disabled={working || zipping}>
                  <DownloadIcon />
                  {zipping ? "Building ZIP…" : `Download all ${done.length} as ZIP`}
                </button>
              )}
            </div>
          </div>

          <ul className="space-y-3">
            {items.map((item, index) => (
              <li key={item.id} className="panel p-4">
                <FileCard item={item} defaultOpen={index === 0} onRemove={() => remove(item)} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function FileCard({ item, defaultOpen, onRemove }: { item: Item; defaultOpen: boolean; onRemove: () => void }) {
  const { report, clean } = item;
  const summary = report ? headline(report) : null;
  const tone = { warn: "text-warn", plain: "text-ink", ok: "text-seal" } as const;

  return (
    <div className="grid grid-cols-[4rem_1fr] gap-x-4 gap-y-3 sm:grid-cols-[4rem_1fr_auto]">
      {/* A plain <img>: the source is a local object URL, so there is nothing to optimize. */}
      <img src={item.previewUrl} alt="" className="h-16 w-16 rounded-md border border-line object-cover" />

      <div className="min-w-0">
        <p className="truncate font-semibold" title={item.file.name}>
          {item.file.name}
        </p>
        <p className="text-sm text-muted">
          {formatBytes(item.file.size)}
          {clean && <> to {formatBytes(clean.blob.size)} clean</>}
        </p>
        {item.status === "working" && <p className="mt-1 text-sm text-muted">Reading and cleaning…</p>}
        {item.status === "error" && <p className="mt-1 text-sm font-medium text-danger">{item.error}</p>}
        {summary && <p className={`mt-1 text-sm font-semibold ${tone[summary.tone]}`}>{summary.text}</p>}
      </div>

      <div className="col-span-2 flex items-start gap-2 sm:col-span-1">
        {clean && (
          <button type="button" className="btn btn-primary" onClick={() => downloadBlob(clean.blob, clean.name)}>
            <DownloadIcon />
            Download clean copy
          </button>
        )}
        <button type="button" className="btn btn-quiet btn-icon" onClick={onRemove} aria-label={`Remove ${item.file.name}`}>
          <CloseIcon />
        </button>
      </div>

      {report && clean && (
        <div className="col-span-2 sm:col-span-3">
          {clean.verified ? (
            <p className="flex items-center gap-1.5 text-sm text-seal">
              <CheckIcon />
              Checked: the clean copy contains no metadata.
            </p>
          ) : (
            <p className="text-sm text-warn">
              The clean copy was rewritten from pixels, but a second scan still found embedded data added by this browser.
            </p>
          )}
          {clean.note && <p className="mt-1 text-sm text-muted">{clean.note}</p>}

          {report.groups.length > 0 && (
            <details className="mt-3 rounded-lg border border-line" open={defaultOpen}>
              <summary className="px-3 py-2 text-sm font-semibold">
                Removed from the clean copy
                {report.exifTagCount > 0 && (
                  <span className="font-normal text-muted"> ({report.exifTagCount} EXIF tags in total)</span>
                )}
              </summary>
              <div className="grid gap-x-8 gap-y-4 border-t border-line px-3 py-3 sm:grid-cols-2">
                {report.groups.map((group) => (
                  <div key={group.title}>
                    <p className={`text-sm font-semibold ${group.title === "Location" ? "text-warn" : ""}`}>{group.title}</p>
                    <dl className="mt-1 space-y-1 text-sm">
                      {group.fields.map((field, index) => (
                        <div key={`${field.label}-${index}`} className="grid grid-cols-[9rem_1fr] gap-2">
                          <dt className="text-muted">{field.label}</dt>
                          <dd className="break-words [overflow-wrap:anywhere]">{field.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
