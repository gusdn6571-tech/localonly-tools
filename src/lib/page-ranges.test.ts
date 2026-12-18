import assert from "node:assert/strict";
import { test } from "node:test";
import { parsePageRanges } from "./page-ranges.ts";

const pages = (input: string, count = 10) => {
  const result = parsePageRanges(input, count);
  assert.ok(result.ok, result.ok ? "" : result.error);
  return result.pages;
};

test("reads single pages and ranges in the order written", () => {
  assert.deepEqual(pages("1-3, 7, 5"), [1, 2, 3, 7, 5]);
  assert.deepEqual(pages("3 1 2"), [3, 1, 2]);
});

test("supports open-ended and reversed ranges", () => {
  assert.deepEqual(pages("8-"), [8, 9, 10]);
  assert.deepEqual(pages("-3"), [1, 2, 3]);
  assert.deepEqual(pages("4 - 2"), [4, 3, 2]);
  assert.deepEqual(pages("2–3"), [2, 3]);
});

test("allows repeats", () => {
  assert.deepEqual(pages("1,1,2-2"), [1, 1, 2]);
});

test("rejects pages outside the document", () => {
  const result = parsePageRanges("2-12", 9);
  assert.equal(result.ok, false);
  assert.match(result.ok ? "" : result.error, /Page 12 doesn't exist.*9 pages/);
  assert.equal(parsePageRanges("0", 9).ok, false);
});

test("rejects empty and malformed input", () => {
  assert.equal(parsePageRanges("  ", 5).ok, false);
  assert.equal(parsePageRanges("1-2-3", 5).ok, false);
  assert.equal(parsePageRanges("-", 5).ok, false);
  assert.equal(parsePageRanges("two", 5).ok, false);
});
