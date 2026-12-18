"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { Dropzone } from "@/components/Dropzone";
import { CopyIcon, DownloadIcon, RedoIcon, UndoIcon } from "@/components/icons";
import { downloadBlob, splitName } from "@/lib/files";
import { applyRedaction, effectScale, type Redaction, type RedactionStyle } from "@/lib/redact";

type Loaded = { name: string; width: number; height: number };
type Drag = { x0: number; y0: number; x1: number; y1: number };
/** The boxes on the image, plus the ones taken off by Undo that Redo can put back. */
type History = { boxes: Redaction[]; undone: Redaction[] };

const EMPTY_HISTORY: History = { boxes: [], undone: [] };

const STYLES: { value: RedactionStyle; label: string }[] = [
  { value: "black", label: "Black box" },
  { value: "blur", label: "Blur" },
  { value: "pixelate", label: "Pixelate" },
];

/** Boxes smaller than this (in image pixels) are treated as an accidental click. */
const MIN_SIZE = 3;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

async function decode(blob: Blob): Promise<{ source: CanvasImageSource; width: number; height: number }> {
  try {
    const bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" });
    return { source: bitmap, width: bitmap.width, height: bitmap.height };
  } catch {
    const url = URL.createObjectURL(blob);
    try {
      const element = new Image();
      element.src = url;
      await element.decode();
      return { source: element, width: element.naturalWidth, height: element.naturalHeight };
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

export function ScreenshotRedactor() {
  const [image, setImage] = useState<Loaded | null>(null);
  const [{ boxes, undone }, setHistory] = useState<History>(EMPTY_HISTORY);
  const [style, setStyle] = useState<RedactionStyle>("black");
  const [strength, setStrength] = useState(6);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  /** What you see. Also receives the pointer events. */
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** The untouched image, kept so Undo can rebuild the picture. */
  const baseRef = useRef<HTMLCanvasElement | null>(null);
  /** The image with every box burned in. This is what gets exported. */
  const flatRef = useRef<HTMLCanvasElement | null>(null);
  const appliedRef = useRef<Redaction[]>([]);
  const dragRef = useRef<Drag | null>(null);

  const load = useCallback(async (blob: Blob, name: string) => {
    try {
      const decoded = await decode(blob);
      if (!decoded.width || !decoded.height) throw new Error("empty image");

      const base = document.createElement("canvas");
      base.width = decoded.width;
      base.height = decoded.height;
      base.getContext("2d")!.drawImage(decoded.source, 0, 0);
      if ("close" in decoded.source) decoded.source.close();

      const flat = document.createElement("canvas");
      flat.width = decoded.width;
      flat.height = decoded.height;
      flat.getContext("2d", { willReadFrequently: true });

      baseRef.current = base;
      flatRef.current = flat;
      appliedRef.current = [];
      setHistory(EMPTY_HISTORY);
      setNotice(null);
      setImage({ name, width: decoded.width, height: decoded.height });
    } catch {
      setNotice({ tone: "error", text: "That file couldn't be opened as an image. Try a PNG, JPG or WebP." });
    }
  }, []);

  // Rebuild the flattened picture whenever the image or the list of boxes changes.
  useEffect(() => {
    const base = baseRef.current;
    const flat = flatRef.current;
    const canvas = canvasRef.current;
    if (!image || !base || !flat || !canvas) return;

    const context = flat.getContext("2d", { willReadFrequently: true })!;
    const scale = effectScale(image.width);
    const applied = appliedRef.current;
    // If boxes were only added, burn the new ones in on top of what is already there.
    // After an undo or a clear, start again from the untouched image.
    const onlyAdded =
      applied.length > 0 && boxes.length >= applied.length && applied.every((box, i) => box === boxes[i]);
    if (!onlyAdded) context.drawImage(base, 0, 0);
    for (const box of onlyAdded ? boxes.slice(applied.length) : boxes) applyRedaction(context, box, scale);
    appliedRef.current = boxes;

    if (canvas.width !== image.width || canvas.height !== image.height) {
      canvas.width = image.width;
      canvas.height = image.height;
    }
    canvas.getContext("2d")!.drawImage(flat, 0, 0);
  }, [image, boxes]);

  const undo = useCallback(() => {
    setHistory((h) =>
      h.boxes.length === 0 ? h : { boxes: h.boxes.slice(0, -1), undone: [...h.undone, h.boxes[h.boxes.length - 1]] },
    );
  }, []);

  const redo = useCallback(() => {
    setHistory((h) =>
      h.undone.length === 0 ? h : { boxes: [...h.boxes, h.undone[h.undone.length - 1]], undone: h.undone.slice(0, -1) },
    );
  }, []);

  // Paste a screenshot from the clipboard, and undo / redo from the keyboard.
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const file = Array.from(event.clipboardData?.files ?? []).find((f) => f.type.startsWith("image/"));
      if (!file) return;
      event.preventDefault();
      if (boxes.length > 0 && !window.confirm("Replace the current image? The boxes you drew will be lost.")) return;
      void load(file, file.name && file.name !== "image.png" ? file.name : "screenshot.png");
    };
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (!image || !(event.ctrlKey || event.metaKey) || target?.closest("input, textarea, select")) return;
      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undo();
      } else if (key === "y" || (key === "z" && event.shiftKey)) {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener("paste", onPaste);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("keydown", onKey);
    };
  }, [boxes.length, image, load, redo, undo]);

  // --- Drawing ---------------------------------------------------------------

  const point = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget;
    const rect = canvas.getBoundingClientRect();
    return {
      x: clamp(((event.clientX - rect.left) / rect.width) * canvas.width, 0, canvas.width),
      y: clamp(((event.clientY - rect.top) / rect.height) * canvas.height, 0, canvas.height),
    };
  };

  const repaint = (preview?: Drag) => {
    const canvas = canvasRef.current;
    const flat = flatRef.current;
    if (!canvas || !flat) return;
    const context = canvas.getContext("2d")!;
    context.drawImage(flat, 0, 0);
    if (!preview) return;

    const x = Math.min(preview.x0, preview.x1);
    const y = Math.min(preview.y0, preview.y1);
    const width = Math.abs(preview.x1 - preview.x0);
    const height = Math.abs(preview.y1 - preview.y0);
    // Keep the outline two CSS pixels wide however much the image is scaled down on screen.
    const unit = canvas.width / canvas.getBoundingClientRect().width;

    context.save();
    context.fillStyle = style === "black" ? "rgba(0, 0, 0, 0.65)" : "rgba(40, 71, 196, 0.3)";
    context.fillRect(x, y, width, height);
    context.lineWidth = 2 * unit;
    context.setLineDash([6 * unit, 4 * unit]);
    context.strokeStyle = "#ffffff";
    context.strokeRect(x, y, width, height);
    context.lineDashOffset = 5 * unit;
    context.strokeStyle = "#2847c4";
    context.strokeRect(x, y, width, height);
    context.restore();
  };

  const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const { x, y } = point(event);
    dragRef.current = { x0: x, y0: y, x1: x, y1: y };
  };

  const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const { x, y } = point(event);
    drag.x1 = x;
    drag.y1 = y;
    repaint(drag);
  };

  const onPointerUp = (event: PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);

    const width = Math.abs(drag.x1 - drag.x0);
    const height = Math.abs(drag.y1 - drag.y0);
    repaint();
    if (width < MIN_SIZE || height < MIN_SIZE) return;
    const box: Redaction = { x: Math.min(drag.x0, drag.x1), y: Math.min(drag.y0, drag.y1), width, height, style, strength };
    setHistory((h) => ({ boxes: [...h.boxes, box], undone: [] }));
    setNotice(null);
  };

  const onPointerCancel = () => {
    dragRef.current = null;
    repaint();
  };

  // --- Export ----------------------------------------------------------------

  const toPng = () =>
    new Promise<Blob>((resolve, reject) => {
      flatRef.current!.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("export failed"))), "image/png");
    });

  const download = async () => {
    if (!image) return;
    try {
      const filename = `${splitName(image.name).base}-redacted.png`;
      downloadBlob(await toPng(), filename);
      setNotice({ tone: "ok", text: `Saved ${filename}.` });
    } catch {
      setNotice({ tone: "error", text: "The image is too large for this browser to export." });
    }
  };

  const copy = async () => {
    try {
      // The promise form keeps this inside the click, which Safari requires.
      await navigator.clipboard.write([new ClipboardItem({ "image/png": toPng() })]);
      setNotice({ tone: "ok", text: "Copied. Paste it into your chat, email or ticket." });
    } catch {
      setNotice({ tone: "error", text: "This browser didn't allow copying an image. Use Download PNG instead." });
    }
  };

  const reset = () => {
    baseRef.current = null;
    flatRef.current = null;
    appliedRef.current = [];
    setImage(null);
    setHistory(EMPTY_HISTORY);
    setNotice(null);
  };

  if (!image) {
    return (
      <div className="space-y-3">
        <Dropzone
          accept="image/*"
          multiple={false}
          onFiles={([file]) => void load(file, file.name)}
          title="Paste or drop a screenshot"
          hint="Press Ctrl+V (⌘V on a Mac) to paste from the clipboard, or drop a PNG, JPG or WebP."
          buttonLabel="Choose an image"
        />
        {notice && <p className="text-sm font-medium text-danger">{notice.text}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="panel flex flex-wrap items-center gap-x-5 gap-y-3 p-3">
        <div className="segmented" role="group" aria-label="Redaction style">
          {STYLES.map((option) => (
            <button key={option.value} type="button" aria-pressed={style === option.value} onClick={() => setStyle(option.value)}>
              {option.label}
            </button>
          ))}
        </div>

        <label className={`flex items-center gap-2 text-sm font-semibold ${style === "black" ? "opacity-40" : ""}`}>
          Strength
          <input
            type="range"
            min={1}
            max={10}
            value={strength}
            disabled={style === "black"}
            onChange={(event) => setStrength(Number(event.target.value))}
            className="w-28"
          />
        </label>

        <div className="ml-auto flex flex-wrap gap-1">
          <button type="button" className="btn btn-quiet" onClick={undo} disabled={boxes.length === 0}>
            <UndoIcon />
            Undo
          </button>
          <button type="button" className="btn btn-quiet" onClick={redo} disabled={undone.length === 0}>
            <RedoIcon />
            Redo
          </button>
          <button type="button" className="btn btn-quiet" onClick={() => setHistory(EMPTY_HISTORY)} disabled={boxes.length === 0}>
            Clear all
          </button>
        </div>
      </div>

      {/* Always present, so picking a style never moves the image under the pointer. */}
      <p className="min-h-10 text-sm text-muted sm:min-h-5">
        {style === "black"
          ? "A black box replaces the pixels completely. Nothing underneath can be recovered."
          : "Blurred or pixelated text can sometimes be recovered. For passwords, keys and account numbers, use Black box."}
      </p>

      <div className="envelope overflow-auto rounded-2xl border border-line p-2 sm:p-4">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`${image.name}. Drag across an area to cover it.`}
          className="mx-auto block h-auto max-w-full cursor-crosshair touch-none select-none rounded-sm shadow-[0_0_0_1px_var(--line)]"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary" onClick={download}>
          <DownloadIcon />
          Download PNG
        </button>
        <button type="button" className="btn" onClick={copy}>
          <CopyIcon />
          Copy image
        </button>
        <button type="button" className="btn btn-quiet" onClick={reset}>
          Start over with another image
        </button>
        <p className="ml-auto text-sm text-muted">
          {image.width} × {image.height}, {boxes.length} {boxes.length === 1 ? "box" : "boxes"}
        </p>
      </div>
      <p aria-live="polite" className={`min-h-5 text-sm ${notice?.tone === "error" ? "font-medium text-danger" : "text-seal"}`}>
        {notice?.text}
      </p>
    </div>
  );
}
