import assert from "node:assert/strict";
import { test } from "node:test";
import { CsvError, csvToObjects, detectDelimiter, parseCsvRows, toCsv } from "./csv.ts";

test("parses quoted fields, doubled quotes and line breaks inside quotes", () => {
  const rows = parseCsvRows('name,note\r\n"Kim, J","said ""hi""\nthen left"\r\n', ",");
  assert.deepEqual(rows, [
    ["name", "note"],
    ["Kim, J", 'said "hi"\nthen left'],
  ]);
});

test("keeps empty cells and skips blank lines and a BOM", () => {
  const rows = parseCsvRows("﻿a,b,c\n\n1,,3\n,,\n", ",");
  assert.deepEqual(rows, [
    ["a", "b", "c"],
    ["1", "", "3"],
    ["", "", ""],
  ]);
});

test("reports an unclosed quote with its line", () => {
  assert.throws(
    () => parseCsvRows('a,b\n1,"open\n2,3', ","),
    (error: unknown) => error instanceof CsvError && error.line === 2,
  );
});

test("detects the delimiter from the first line, ignoring quoted text", () => {
  assert.equal(detectDelimiter("a;b;c\n1;2;3"), ";");
  assert.equal(detectDelimiter("a\tb\tc"), "\t");
  assert.equal(detectDelimiter('"x;y;z",b,c'), ",");
  assert.equal(detectDelimiter("single"), ",");
});

test("builds objects from the header row and infers simple types", () => {
  const records = csvToObjects("id,name,active,zip,big\n1,Ada,true,01234,12345678901234567890\n2,,false,,", {
    detectTypes: true,
  });
  assert.deepEqual(records, [
    { id: 1, name: "Ada", active: true, zip: "01234", big: "12345678901234567890" },
    { id: 2, name: "", active: false, zip: "", big: "" },
  ]);
});

test("leaves every cell as text when type detection is off", () => {
  assert.deepEqual(csvToObjects("n\n42"), [{ n: "42" }]);
});

test("names missing, duplicate and extra columns", () => {
  const records = csvToObjects("a,,a\n1,2,3,4");
  assert.deepEqual(records, [{ a: "1", column_2: "2", a_2: "3", column_4: "4" }]);
});

test("writes objects with a union header, flattening nested objects", () => {
  const csv = toCsv([
    { id: 1, user: { name: "Ada", tags: ["x", "y"] } },
    { id: 2, note: 'needs "quotes", and a comma' },
  ]);
  assert.equal(
    csv,
    [
      "id,user.name,user.tags,note",
      '1,Ada,"[""x"",""y""]",',
      '2,,,"needs ""quotes"", and a comma"',
    ].join("\n"),
  );
});

test("writes arrays of arrays without a header and wraps a single object", () => {
  assert.equal(toCsv([[1, "a"], [2, "b"]], ";"), "1;a\n2;b");
  assert.equal(toCsv({ a: 1, b: null }), "a,b\n1,");
  assert.equal(toCsv(["x", "y"]), "value\nx\ny");
});

test("round-trips through CSV", () => {
  const data = [
    { city: "Seoul", note: "line one\nline two", n: 3 },
    { city: " padded ", note: "", n: -1.5 },
  ];
  assert.deepEqual(csvToObjects(toCsv(data), { detectTypes: true }), data);
});
