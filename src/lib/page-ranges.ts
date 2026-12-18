export type PageRangeResult =
  | { ok: true; pages: number[] }
  | { ok: false; error: string };

const MAX_PAGES = 50_000;

/**
 * Parses "1-3, 7, 10-" into 1-based page numbers, in the order written.
 * "5-2" counts down, "-3" means from the first page, "8-" means to the last.
 */
export function parsePageRanges(input: string, pageCount: number): PageRangeResult {
  const text = input.replace(/\s*[-–—]\s*/g, "-").trim();
  if (!text) {
    return { ok: false, error: "Enter the pages to keep, for example 1-3, 5." };
  }

  const pages: number[] = [];
  for (const token of text.split(/[\s,;]+/).filter(Boolean)) {
    const match = /^(\d+)?(-)?(\d+)?$/.exec(token);
    if (!match || (!match[1] && !match[3])) {
      return { ok: false, error: `"${token}" isn't a page or a range. Use numbers like 2 or 4-9.` };
    }
    const isRange = Boolean(match[2]);
    const from = match[1] ? Number(match[1]) : 1;
    const to = match[3] ? Number(match[3]) : isRange ? pageCount : from;

    for (const page of [from, to]) {
      if (page < 1 || page > pageCount) {
        return {
          ok: false,
          error: `Page ${page} doesn't exist. This PDF has ${pageCount} ${pageCount === 1 ? "page" : "pages"}.`,
        };
      }
    }

    const step = from <= to ? 1 : -1;
    for (let page = from; page !== to + step; page += step) {
      pages.push(page);
      if (pages.length > MAX_PAGES) {
        return { ok: false, error: `That selection is longer than ${MAX_PAGES.toLocaleString("en-US")} pages.` };
      }
    }
  }
  return { ok: true, pages };
}
