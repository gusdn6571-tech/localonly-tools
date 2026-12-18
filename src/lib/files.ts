export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  const digits = value >= 100 ? 0 : value >= 10 ? 1 : 2;
  return `${value.toFixed(digits)} ${units[unit]}`;
}

/** "42% smaller", "8% larger" or "same size". */
export function sizeChange(before: number, after: number): string {
  if (before <= 0) return "";
  const percent = Math.round((Math.abs(after - before) / before) * 100);
  if (percent === 0) return "same size";
  return `${percent}% ${after < before ? "smaller" : "larger"}`;
}

export function splitName(name: string): { base: string; ext: string } {
  const dot = name.lastIndexOf(".");
  if (dot <= 0) return { base: name, ext: "" };
  return { base: name.slice(0, dot), ext: name.slice(dot + 1).toLowerCase() };
}

/** Returns `name`, or `name-2`, `name-3`… if it is already taken, and records it. */
export function uniqueName(taken: Set<string>, name: string): string {
  const { base, ext } = splitName(name);
  let candidate = name;
  for (let i = 2; taken.has(candidate.toLowerCase()); i++) {
    candidate = ext ? `${base}-${i}.${ext}` : `${base}-${i}`;
  }
  taken.add(candidate.toLowerCase());
  return candidate;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the browser time to start the download before releasing the memory.
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Wraps bytes from a library (pdf-lib, jszip) in a Blob. */
export function bytesToBlob(bytes: Uint8Array, type: string): Blob {
  return new Blob([bytes as Uint8Array<ArrayBuffer>], { type });
}
