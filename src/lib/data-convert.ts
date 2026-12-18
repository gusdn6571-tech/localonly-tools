import { parseAllDocuments, stringify as stringifyYaml } from "yaml";
import { csvToObjects, toCsv, type CsvDelimiter } from "./csv.ts";

export type DataFormat = "json" | "csv" | "yaml";

export const FORMAT_LABEL: Record<DataFormat, string> = { json: "JSON", csv: "CSV", yaml: "YAML" };

export type ConvertOptions = {
  /** Spaces per level; "tab" for tabs, 0 for minified JSON. */
  indent: 2 | 4 | "tab" | 0;
  delimiter: CsvDelimiter | "auto";
  /** Turn CSV cells like 42, true and null into numbers, booleans and null. */
  detectTypes: boolean;
};

export const DEFAULT_OPTIONS: ConvertOptions = { indent: 2, delimiter: "auto", detectTypes: true };

export type ConvertResult =
  | { ok: true; output: string; summary: string }
  | { ok: false; error: string };

/**
 * Reads every document in the text. One document gives its value; a file with several, such as
 * a set of Kubernetes manifests split by `---`, gives a list with one entry per document.
 * Merge keys (`<<: *anchor`) are expanded, as the tools that read these files do.
 */
function parseYamlText(text: string): unknown {
  const docs = parseAllDocuments(text, { merge: true });
  for (const doc of docs) {
    if (doc.errors.length > 0) throw doc.errors[0];
  }
  const values = docs.map((doc) => doc.toJS() as unknown);
  if (values.length <= 1) return values[0] ?? null;
  // A stray `---` at the start or end makes an empty document: not worth an entry.
  const filled = values.filter((value) => value !== null);
  return filled.length === 1 ? filled[0] : filled;
}

export function parseData(text: string, format: DataFormat, options: ConvertOptions): unknown {
  switch (format) {
    case "json":
      return JSON.parse(text);
    case "yaml":
      return parseYamlText(text);
    case "csv":
      return csvToObjects(text, { delimiter: options.delimiter, detectTypes: options.detectTypes });
  }
}

export function serializeData(value: unknown, format: DataFormat, options: ConvertOptions): string {
  switch (format) {
    case "json": {
      const indent = options.indent === "tab" ? "\t" : options.indent;
      return JSON.stringify(value ?? null, null, indent);
    }
    case "yaml": {
      const indent = options.indent === 4 ? 4 : 2;
      return stringifyYaml(value ?? null, { indent, lineWidth: 0 }).trimEnd();
    }
    case "csv":
      return toCsv(value, options.delimiter === "auto" ? "," : options.delimiter);
  }
}

function describe(value: unknown): string {
  const plural = (n: number, word: string) => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;
  if (Array.isArray(value)) return `list of ${plural(value.length, "item")}`;
  if (value !== null && typeof value === "object") return `object with ${plural(Object.keys(value).length, "key")}`;
  if (value === null || value === undefined) return "empty value";
  return `single ${typeof value}`;
}

const JSON_LITERAL = /true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;

/**
 * Index of the first character that stops `text` from being valid JSON, or -1 if it is valid.
 * Browsers word JSON errors differently and often leave out where the problem is, so the
 * position is worked out here instead.
 */
export function findJsonError(text: string): number {
  const end = text.length;
  let i = 0;

  const fail = (at: number): never => {
    throw Math.min(at, end);
  };
  const skipSpace = () => {
    while (i < end && (text[i] === " " || text[i] === "\n" || text[i] === "\r" || text[i] === "\t")) i++;
  };
  const readString = () => {
    i++;
    for (;;) {
      if (i >= end) fail(end);
      const ch = text[i];
      if (ch === '"') {
        i++;
        return;
      }
      if (ch === "\\") {
        const next = text[i + 1] ?? "";
        if (next === "u" && /^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6))) i += 6;
        else if (next !== "" && '"\\/bfnrt'.includes(next)) i += 2;
        else fail(i);
      } else if (ch < " ") {
        fail(i);
      } else {
        i++;
      }
    }
  };
  const readValue = () => {
    skipSpace();
    const ch = text[i];
    if (ch === "{" || ch === "[") {
      const close = ch === "{" ? "}" : "]";
      i++;
      skipSpace();
      if (text[i] === close) {
        i++;
        return;
      }
      for (;;) {
        if (ch === "{") {
          skipSpace();
          if (text[i] !== '"') fail(i);
          readString();
          skipSpace();
          if (text[i] !== ":") fail(i);
          i++;
        }
        readValue();
        skipSpace();
        if (text[i] === close) {
          i++;
          return;
        }
        if (text[i] !== ",") fail(i);
        i++;
      }
    }
    if (ch === '"') return readString();
    JSON_LITERAL.lastIndex = i;
    const literal = JSON_LITERAL.exec(text);
    if (!literal) fail(i);
    i += literal![0].length;
  };

  try {
    readValue();
    skipSpace();
    if (i < end) fail(i);
    return -1;
  } catch (thrown) {
    // Anything other than a position (such as nesting too deep to walk) means "unknown".
    return typeof thrown === "number" ? thrown : -1;
  }
}

function errorMessage(error: unknown, text: string, format?: DataFormat): string {
  const message = error instanceof Error ? error.message : String(error);
  if (format !== "json" || /line \d+/.test(message)) return message;
  const at = findJsonError(text);
  if (at < 0) return message;
  const before = text.slice(0, at);
  const line = before.split("\n").length;
  const column = before.length - before.lastIndexOf("\n");
  return `${message} (line ${line}, column ${column})`;
}

export function convertData(
  text: string,
  from: DataFormat,
  to: DataFormat,
  options: ConvertOptions,
): ConvertResult {
  if (!text.trim()) return { ok: true, output: "", summary: "" };
  let value: unknown;
  try {
    value = parseData(text, from, options);
  } catch (error) {
    return { ok: false, error: errorMessage(error, text, from) };
  }
  try {
    return { ok: true, output: serializeData(value, to, options), summary: describe(value) };
  } catch (error) {
    return { ok: false, error: `Couldn't write ${FORMAT_LABEL[to]}: ${errorMessage(error, "")}` };
  }
}

/** Best guess from the file extension, then from how the text starts. */
export function detectFormat(text: string, filename = ""): DataFormat {
  const ext = filename.toLowerCase().split(".").pop() ?? "";
  if (ext === "json") return "json";
  if (ext === "csv" || ext === "tsv") return "csv";
  if (ext === "yaml" || ext === "yml") return "yaml";

  const trimmed = text.trim();
  // Anything that opens like JSON is treated as JSON, so a typo shows a JSON error.
  if (/^[[{]/.test(trimmed)) return "json";
  const firstLine = trimmed.split(/\r?\n/, 1)[0] ?? "";
  if (/^(---|- |[\w"'.-]+:(\s|$))/.test(firstLine)) return "yaml";
  if (/[,;\t|]/.test(firstLine)) return "csv";
  return "yaml";
}

export const FILE_INFO: Record<DataFormat, { extension: string; mime: string }> = {
  json: { extension: "json", mime: "application/json" },
  csv: { extension: "csv", mime: "text/csv" },
  yaml: { extension: "yaml", mime: "application/yaml" },
};
