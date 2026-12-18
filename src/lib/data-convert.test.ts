import assert from "node:assert/strict";
import { test } from "node:test";
import { convertData, DEFAULT_OPTIONS, detectFormat, findJsonError } from "./data-convert.ts";

const convert = (text: string, from: Parameters<typeof convertData>[1], to: Parameters<typeof convertData>[2]) => {
  const result = convertData(text, from, to, DEFAULT_OPTIONS);
  assert.ok(result.ok, result.ok ? "" : result.error);
  return result.output;
};

test("converts JSON to CSV and back", () => {
  const json = '[{"id":1,"name":"Ada"},{"id":2,"name":"Lin, Q"}]';
  const csv = convert(json, "json", "csv");
  assert.equal(csv, 'id,name\n1,Ada\n2,"Lin, Q"');
  assert.deepEqual(JSON.parse(convert(csv, "csv", "json")), JSON.parse(json));
});

test("converts JSON to YAML and back", () => {
  const yaml = convert('{"service":{"port":8080,"hosts":["a","b"]}}', "json", "yaml");
  assert.equal(yaml, "service:\n  port: 8080\n  hosts:\n    - a\n    - b");
  assert.deepEqual(JSON.parse(convert(yaml, "yaml", "json")), { service: { port: 8080, hosts: ["a", "b"] } });
});

test("formats JSON with the chosen indent", () => {
  const minified = convertData('{ "a": [1, 2] }', "json", "json", { ...DEFAULT_OPTIONS, indent: 0 });
  assert.deepEqual(minified, { ok: true, output: '{"a":[1,2]}', summary: "object with 1 key" });
  const tabbed = convertData('{"a":1}', "json", "json", { ...DEFAULT_OPTIONS, indent: "tab" });
  assert.equal(tabbed.ok && tabbed.output, '{\n\t"a": 1\n}');
});

test("reports invalid input with a line number", () => {
  const json = convertData('{\n  "a": 1,\n}', "json", "yaml", DEFAULT_OPTIONS);
  assert.equal(json.ok, false);
  assert.match(json.ok ? "" : json.error, /line 3/);

  const yaml = convertData("a: 1\n b: [", "yaml", "json", DEFAULT_OPTIONS);
  assert.equal(yaml.ok, false);
  assert.match(yaml.ok ? "" : yaml.error, /line \d+, column \d+/);
});

test("treats blank input as nothing to do", () => {
  assert.deepEqual(convertData("  \n", "json", "csv", DEFAULT_OPTIONS), { ok: true, output: "", summary: "" });
});

test("guesses the format from the file name or the text", () => {
  assert.equal(detectFormat("anything", "export.TSV"), "csv");
  assert.equal(detectFormat("x", "config.yml"), "yaml");
  assert.equal(detectFormat('  {"a": 1}'), "json");
  assert.equal(detectFormat("name: app\nport: 80"), "yaml");
  assert.equal(detectFormat("- one\n- two"), "yaml");
  assert.equal(detectFormat("id,name\n1,Ada"), "csv");
  assert.equal(detectFormat("{broken"), "json");
});

test("locates JSON errors that the engine reports without a position", () => {
  const trailingComma = convertData('{\n  "a": 1,\n  "b": [1, 2,]\n}', "json", "csv", DEFAULT_OPTIONS);
  assert.equal(trailingComma.ok, false);
  assert.match(trailingComma.ok ? "" : trailingComma.error, /\(line 3, column 14\)$|line 3 column 14/);
});

test("finds the first invalid character in JSON text", () => {
  const valid = ['{"a":[1,2.5e3,{"b":null}],"c":"x\\n\\u00e9","d":true}', " [ ] ", "-0", '"s"', "{}"];
  for (const text of valid) assert.equal(findJsonError(text), -1, text);

  assert.equal(findJsonError("[1, 2,]"), 6);
  assert.equal(findJsonError('{"a": 1 "b": 2}'), 8);
  assert.equal(findJsonError("{a: 1}"), 1);
  assert.equal(findJsonError('{"a": 01}'), 7);
  assert.equal(findJsonError('["unterminated'), 14);
  assert.equal(findJsonError('{"a": 1} extra'), 9);
  assert.equal(findJsonError('"bad \\x escape"'), 5);
  assert.equal(findJsonError("[1, 2"), 5);
  assert.equal(findJsonError("'single'"), 0);
});
