"use client";

import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";
import { useRef, useState } from "react";
import { Dropzone } from "@/components/Dropzone";
import { ArrowDownIcon, ArrowUpIcon, CloseIcon, DownloadIcon, GripIcon } from "@/components/icons";
import { bytesToBlob, downloadBlob, formatBytes, splitName, uniqueName } from "@/lib/files";
import { parsePageRanges } from "@/lib/page-ranges";

const PDF_ACCEPT = "application/pdf,.pdf";

const pageWord = (n: number) => `${n} ${n === 1 ? "page" : "pages"}`;

/** Lets the browser paint a status message before a long synchronous stretch of work. */
const nextFrame = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

async function loadPdf(file: File): Promise<PDFDocument> {
  try {
    return await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/encrypt/i.test(message)) {
      throw new Error("Password-protected. Save an unlocked copy from your PDF reader, then add that.");
    }
    throw new Error("This file isn't a PDF that can be read.");
  }
}

type Outcome = { tone: "ok" | "error"; text: string } | null;

function OutcomeLine({ outcome }: { outcome: Outcome }) {
  return (
    <p aria-live="polite" className={`min-h-5 text-sm ${outcome?.tone === "error" ? "font-medium text-danger" : "text-seal"}`}>
      {outcome?.text}
    </p>
  );
}

/** The starting mode can be set by a task page such as /split-pdf. */
export function PdfTool({ initialMode = "merge" }: { initialMode?: "merge" | "extract" }) {
  const [mode, setMode] = useState<"merge" | "extract">(initialMode);

  return (
    <div className="space-y-5">
      <div className="segmented" role="group" aria-label="What do you want to do?">
        <button type="button" aria-pressed={mode === "merge"} onClick={() => setMode("merge")}>
          Merge PDFs
        </button>
        <button type="button" aria-pressed={mode === "extract"} onClick={() => setMode("extract")}>
          Extract pages
        </button>
      </div>
      {/* Both stay mounted so switching back and forth doesn't lose the files you added. */}
      <div hidden={mode !== "merge"}>
        <MergePanel />
      </div>
      <div hidden={mode !== "extract"}>
        <ExtractPanel />
      </div>
    </div>
  );
}

// --- Merge -----------------------------------------------------------------

type MergeItem = { id: string; file: File; pages?: number; error?: string };

let nextId = 0;

function MergePanel() {
  const [items, setItems] = useState<MergeItem[]>([]);
  const [name, setName] = useState("merged.pdf");
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const docs = useRef(new Map<string, PDFDocument>());
  const dragging = useRef<string | null>(null);

  const addFiles = (files: File[]) => {
    const added: MergeItem[] = files.map((file) => ({ id: `pdf-${nextId++}`, file }));
    setItems((current) => [...current, ...added]);
    setOutcome(null);
    for (const item of added) {
      loadPdf(item.file).then(
        (doc) => {
          docs.current.set(item.id, doc);
          setItems((current) => current.map((o) => (o.id === item.id ? { ...o, pages: doc.getPageCount() } : o)));
        },
        (error: Error) =>
          setItems((current) => current.map((o) => (o.id === item.id ? { ...o, error: error.message } : o))),
      );
    }
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    setItems((current) => {
      const next = [...current];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });
  };

  const remove = (id: string) => {
    docs.current.delete(id);
    setItems((current) => current.filter((item) => item.id !== id));
  };

  const ready = items.filter((item) => item.pages !== undefined);
  const loading = items.some((item) => item.pages === undefined && !item.error);
  const totalPages = ready.reduce((sum, item) => sum + (item.pages ?? 0), 0);

  const merge = async () => {
    setBusy(true);
    setOutcome(null);
    await nextFrame();
    try {
      const output = await PDFDocument.create();
      for (const item of ready) {
        const source = docs.current.get(item.id)!;
        const pages = await output.copyPages(source, source.getPageIndices());
        pages.forEach((page) => output.addPage(page));
      }
      const bytes = await output.save();
      const filename = /\.pdf$/i.test(name.trim()) ? name.trim() : `${name.trim() || "merged"}.pdf`;
      downloadBlob(bytesToBlob(bytes, "application/pdf"), filename);
      setOutcome({ tone: "ok", text: `Saved ${filename}: ${pageWord(output.getPageCount())}, ${formatBytes(bytes.length)}.` });
    } catch {
      setOutcome({ tone: "error", text: "The merge failed. One of the PDFs may be damaged; remove it and try again." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <Dropzone
        accept={PDF_ACCEPT}
        onFiles={addFiles}
        compact={items.length > 0}
        title={items.length > 0 ? "Drop more PDFs, or" : "Drop PDFs to merge"}
        hint="Add two or more files. They are joined in the order shown, and you can rearrange them first."
        buttonLabel={items.length > 0 ? "Add PDFs" : "Choose PDFs"}
      />

      {items.length > 0 && (
        <>
          <ol className="panel divide-y divide-line">
            {items.map((item, index) => (
              <li
                key={item.id}
                draggable
                onDragStart={(event) => {
                  dragging.current = item.id;
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", item.file.name);
                }}
                onDragOver={(event) => {
                  if (!dragging.current) return;
                  event.preventDefault();
                  const from = items.findIndex((other) => other.id === dragging.current);
                  if (from !== -1 && from !== index) move(from, index);
                }}
                onDragEnd={() => {
                  dragging.current = null;
                }}
                className="flex items-center gap-3 px-3 py-2.5"
              >
                <GripIcon className="shrink-0 cursor-grab text-muted" />
                <span className="w-6 shrink-0 text-right text-sm font-semibold tabular-nums text-muted">{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium" title={item.file.name}>
                    {item.file.name}
                  </p>
                  <p className={`text-sm ${item.error ? "font-medium text-danger" : "text-muted"}`}>
                    {item.error ?? (item.pages === undefined ? "Reading…" : `${pageWord(item.pages)}, ${formatBytes(item.file.size)}`)}
                  </p>
                </div>
                <button type="button" className="btn btn-quiet btn-icon" onClick={() => move(index, index - 1)} disabled={index === 0} aria-label={`Move ${item.file.name} up`}>
                  <ArrowUpIcon />
                </button>
                <button type="button" className="btn btn-quiet btn-icon" onClick={() => move(index, index + 1)} disabled={index === items.length - 1} aria-label={`Move ${item.file.name} down`}>
                  <ArrowDownIcon />
                </button>
                <button type="button" className="btn btn-quiet btn-icon" onClick={() => remove(item.id)} aria-label={`Remove ${item.file.name}`}>
                  <CloseIcon />
                </button>
              </li>
            ))}
          </ol>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <label htmlFor="merged-name" className="mb-1.5 block text-sm font-semibold">
                Name of the merged file
              </label>
              <input id="merged-name" className="field w-64 max-w-full" value={name} onChange={(event) => setName(event.target.value)} />
            </div>
            <button type="button" className="btn btn-primary" onClick={merge} disabled={busy || loading || ready.length < 2}>
              <DownloadIcon />
              {busy ? "Merging…" : ready.length < 2 ? "Add at least two PDFs" : `Merge ${ready.length} PDFs (${pageWord(totalPages)})`}
            </button>
          </div>
          <OutcomeLine outcome={outcome} />
        </>
      )}
    </div>
  );
}

// --- Extract / split -------------------------------------------------------

type Source = { file: File; doc: PDFDocument; pages: number };

function ExtractPanel() {
  const [source, setSource] = useState<Source | null>(null);
  const [range, setRange] = useState("");
  const [split, setSplit] = useState<"one" | "each">("one");
  const [busy, setBusy] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome>(null);

  const open = async ([file]: File[]) => {
    setOutcome(null);
    setBusy("Reading…");
    try {
      const doc = await loadPdf(file);
      const pages = doc.getPageCount();
      setSource({ file, doc, pages });
      setRange(pages > 1 ? `1-${pages}` : "1");
    } catch (error) {
      setOutcome({ tone: "error", text: `${file.name}: ${(error as Error).message}` });
    } finally {
      setBusy(null);
    }
  };

  const parsed = source ? parsePageRanges(range, source.pages) : null;
  const selection = parsed?.ok ? parsed.pages : [];

  const extract = async () => {
    if (!source || selection.length === 0) return;
    const { base } = splitName(source.file.name);
    setOutcome(null);
    setBusy("Writing…");
    await nextFrame();
    try {
      if (split === "one") {
        const output = await PDFDocument.create();
        const pages = await output.copyPages(source.doc, selection.map((page) => page - 1));
        pages.forEach((page) => output.addPage(page));
        const bytes = await output.save();
        const filename = `${base}-pages.pdf`;
        downloadBlob(bytesToBlob(bytes, "application/pdf"), filename);
        setOutcome({ tone: "ok", text: `Saved ${filename}: ${pageWord(selection.length)}, ${formatBytes(bytes.length)}.` });
      } else {
        const zip = new JSZip();
        const names = new Set<string>();
        const digits = String(source.pages).length;
        for (let i = 0; i < selection.length; i++) {
          const output = await PDFDocument.create();
          const [page] = await output.copyPages(source.doc, [selection[i] - 1]);
          output.addPage(page);
          const filename = `${base}-page-${String(selection[i]).padStart(digits, "0")}.pdf`;
          zip.file(uniqueName(names, filename), await output.save());
          if (i % 5 === 4) {
            setBusy(`Writing page ${i + 1} of ${selection.length}…`);
            await nextFrame();
          }
        }
        const filename = `${base}-pages.zip`;
        downloadBlob(await zip.generateAsync({ type: "blob" }), filename);
        setOutcome({ tone: "ok", text: `Saved ${filename} with ${selection.length} separate ${selection.length === 1 ? "PDF" : "PDFs"}.` });
      }
    } catch {
      setOutcome({ tone: "error", text: "Those pages couldn't be written. The PDF may be damaged." });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      <Dropzone
        accept={PDF_ACCEPT}
        multiple={false}
        onFiles={open}
        compact={source !== null}
        title={source ? "Drop a different PDF, or" : "Drop a PDF to take pages from"}
        hint="One file at a time. You choose which pages to keep in the next step."
        buttonLabel={source ? "Choose another PDF" : "Choose a PDF"}
      />

      {source && (
        <div className="panel space-y-5 p-4 sm:p-5">
          <p>
            <span className="font-semibold [overflow-wrap:anywhere]">{source.file.name}</span>
            <span className="text-muted">
              {" "}
              has {pageWord(source.pages)} ({formatBytes(source.file.size)})
            </span>
          </p>

          <div>
            <label htmlFor="page-range" className="mb-1.5 block text-sm font-semibold">
              Pages to keep
            </label>
            <input
              id="page-range"
              className="field w-full max-w-md font-mono"
              value={range}
              onChange={(event) => setRange(event.target.value)}
              placeholder="1-3, 7, 10-12"
              spellCheck={false}
              autoComplete="off"
              aria-describedby="page-range-help"
              aria-invalid={parsed ? !parsed.ok : undefined}
            />
            <p id="page-range-help" className={`mt-1.5 text-sm ${parsed && !parsed.ok ? "font-medium text-danger" : "text-muted"}`}>
              {parsed && !parsed.ok
                ? parsed.error
                : "Separate pages and ranges with commas. Pages are written in the order you list them, so 3, 1, 2 reorders and 5-1 reverses."}
            </p>
          </div>

          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">Save as</legend>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <label className="flex cursor-pointer items-center gap-2">
                <input type="radio" name="split" checked={split === "one"} onChange={() => setSplit("one")} />
                One PDF with these pages
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input type="radio" name="split" checked={split === "each"} onChange={() => setSplit("each")} />
                One PDF per page, in a ZIP
              </label>
            </div>
          </fieldset>

          <div className="flex flex-wrap items-center gap-4">
            <button type="button" className="btn btn-primary" onClick={extract} disabled={busy !== null || selection.length === 0}>
              <DownloadIcon />
              {busy ?? (split === "one" ? `Extract ${pageWord(selection.length)}` : `Split into ${selection.length} ${selection.length === 1 ? "PDF" : "PDFs"}`)}
            </button>
          </div>
        </div>
      )}
      <OutcomeLine outcome={outcome} />
    </div>
  );
}
