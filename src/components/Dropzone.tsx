"use client";

import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { useDropGuard } from "@/lib/use-drop-guard";

type Props = {
  /** Value for the file input's `accept` attribute. */
  accept: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  title: string;
  hint?: ReactNode;
  buttonLabel?: string;
  /** A shorter version, used once files have been added. */
  compact?: boolean;
};

const hasFiles = (event: DragEvent) => Array.from(event.dataTransfer.types).includes("Files");

/**
 * Drag-and-drop target styled like the inside of a security envelope, with a clear "window"
 * for the instructions. Also opens the file picker on click or from the keyboard.
 */
export function Dropzone({ accept, multiple = true, onFiles, title, hint, buttonLabel, compact = false }: Props) {
  const [over, setOver] = useState(false);
  const depth = useRef(0);
  useDropGuard();

  const deliver = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
  };

  return (
    <label
      className={`dropzone envelope block cursor-pointer rounded-2xl border transition-colors ${
        compact ? "p-2.5" : "p-3 sm:p-6"
      } ${over ? "border-primary" : "border-line"}`}
      onDragEnter={(event) => {
        if (!hasFiles(event)) return;
        depth.current++;
        setOver(true);
      }}
      onDragLeave={(event) => {
        if (!hasFiles(event)) return;
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) setOver(false);
      }}
      onDragOver={(event) => {
        if (hasFiles(event)) event.preventDefault();
      }}
      onDrop={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        depth.current = 0;
        setOver(false);
        deliver(event.dataTransfer.files);
      }}
    >
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(event) => {
          deliver(event.target.files);
          event.target.value = "";
        }}
      />
      <span
        className={`flex rounded-lg border bg-surface text-center transition-colors ${
          over ? "border-primary" : "border-line"
        } ${
          compact
            ? "flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 py-3"
            : "flex-col items-center gap-3 px-5 py-10 sm:py-14"
        }`}
      >
        <span className={`font-display font-bold tracking-tight ${compact ? "text-base" : "text-2xl sm:text-3xl"}`}>
          {over ? "Drop to add" : title}
        </span>
        {hint && !compact && <span className="max-w-md text-sm text-muted">{hint}</span>}
        <span className={`btn ${compact ? "" : "btn-primary mt-1"}`} aria-hidden="true">
          {buttonLabel ?? (multiple ? "Choose files" : "Choose a file")}
        </span>
      </span>
    </label>
  );
}
