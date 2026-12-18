export type CsvDelimiter = "," | ";" | "\t" | "|";

const DELIMITERS: CsvDelimiter[] = [",", ";", "\t", "|"];

export class CsvError extends Error {
  line: number;
  constructor(message: string, line: number) {
    super(message);
    this.name = "CsvError";
    this.line = line;
  }
}

/** Picks the delimiter that appears most often in the first line, outside quotes. */
export function detectDelimiter(text: string): CsvDelimiter {
  const counts = new Map<string, number>(DELIMITERS.map((d) => [d, 0]));
  let inQuotes = false;
  let seenContent = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
      seenContent = true;
    } else if (!inQuotes && (ch === "\n" || ch === "\r")) {
      if (seenContent) break;
    } else {
      seenContent = true;
      if (!inQuotes && counts.has(ch)) counts.set(ch, counts.get(ch)! + 1);
    }
  }
  let best: CsvDelimiter = ",";
  let max = 0;
  for (const d of DELIMITERS) {
    const n = counts.get(d)!;
    if (n > max) {
      max = n;
      best = d;
    }
  }
  return best;
}

/** RFC 4180 parser: quoted fields, doubled quotes, line breaks inside quotes, CRLF or LF. */
export function parseCsvRows(text: string, delimiter: CsvDelimiter): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let wasQuoted = false;
  let line = 1;
  let quoteLine = 1;

  const endField = () => {
    row.push(field);
    field = "";
    wasQuoted = false;
  };

  for (let i = text.charCodeAt(0) === 0xfeff ? 1 : 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        if (ch === "\n") line++;
        field += ch;
      }
    } else if (ch === '"' && field === "" && !wasQuoted) {
      inQuotes = true;
      wasQuoted = true;
      quoteLine = line;
    } else if (ch === delimiter) {
      endField();
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      line++;
      const blankLine = row.length === 0 && field === "" && !wasQuoted;
      if (!blankLine) {
        endField();
        rows.push(row);
        row = [];
      }
    } else {
      field += ch;
    }
  }

  if (inQuotes) {
    throw new CsvError(`The quoted value that starts on line ${quoteLine} is never closed.`, quoteLine);
  }
  if (row.length > 0 || field !== "" || wasQuoted) {
    endField();
    rows.push(row);
  }
  return rows;
}

const NUMBER = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/;

function inferType(value: string): unknown {
  if (value === "true") return true;
  if (value === "false") return false;
  if (value === "null") return null;
  if (NUMBER.test(value)) {
    const n = Number(value);
    // Long digit strings (IDs, card numbers) stay text so they don't lose precision.
    if (Number.isFinite(n) && (Number.isSafeInteger(n) || /[.eE]/.test(value))) return n;
  }
  return value;
}

export type CsvParseOptions = {
  delimiter?: CsvDelimiter | "auto";
  detectTypes?: boolean;
};

/** Reads CSV with a header row into one object per data row. */
export function csvToObjects(text: string, options: CsvParseOptions = {}): Record<string, unknown>[] {
  const delimiter =
    !options.delimiter || options.delimiter === "auto" ? detectDelimiter(text) : options.delimiter;
  const rows = parseCsvRows(text, delimiter);
  if (rows.length === 0) return [];

  const seen = new Set<string>();
  const header = rows[0].map((raw, index) => {
    const name = raw.trim() || `column_${index + 1}`;
    let unique = name;
    for (let i = 2; seen.has(unique); i++) unique = `${name}_${i}`;
    seen.add(unique);
    return unique;
  });

  return rows.slice(1).map((cells) => {
    const record: Record<string, unknown> = {};
    const width = Math.max(header.length, cells.length);
    for (let i = 0; i < width; i++) {
      const value = cells[i] ?? "";
      record[header[i] ?? `column_${i + 1}`] = options.detectTypes ? inferType(value) : value;
    }
    return record;
  });
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) && !(value instanceof Date);
}

/** { a: { b: 1 } } becomes { "a.b": 1 }. Arrays are kept whole. */
function flatten(source: Record<string, unknown>, prefix: string, target: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(source)) {
    if (isPlainObject(value) && Object.keys(value).length > 0) {
      flatten(value, `${prefix}${key}.`, target);
    } else {
      target[prefix + key] = value;
    }
  }
}

function cellText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function escapeCell(text: string, delimiter: string): string {
  if (/["\r\n]/.test(text) || text.includes(delimiter) || /^\s|\s$/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * Writes any parsed value as CSV. An array of objects becomes a header plus one row each
 * (nested objects flattened to dotted column names); an array of arrays is written as-is.
 */
export function toCsv(value: unknown, delimiter: CsvDelimiter = ","): string {
  const items: unknown[] = Array.isArray(value) ? value : [value];
  if (items.length === 0) return "";

  const line = (cells: unknown[]) => cells.map((c) => escapeCell(cellText(c), delimiter)).join(delimiter);

  if (items.every(Array.isArray)) {
    return (items as unknown[][]).map(line).join("\n");
  }

  const records = items.map((item) => {
    const flat: Record<string, unknown> = {};
    if (isPlainObject(item)) flatten(item, "", flat);
    else flat.value = item;
    return flat;
  });

  const header: string[] = [];
  const known = new Set<string>();
  for (const record of records) {
    for (const key of Object.keys(record)) {
      if (!known.has(key)) {
        known.add(key);
        header.push(key);
      }
    }
  }

  return [line(header), ...records.map((record) => line(header.map((key) => record[key])))].join("\n");
}
