import assert from "node:assert/strict";
import { test } from "node:test";
import { TASKS } from "./tasks.ts";
import { TOOLS } from "./tools.ts";

const TITLE_SUFFIX = " | LocalOnly Tools";

test("every task page has its own address and opens a tool that exists", () => {
  const taken = new Set<string>(["about", "privacy", ...TOOLS.map((tool) => tool.slug)]);
  for (const task of TASKS) {
    assert.match(task.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, task.slug);
    assert.ok(!taken.has(task.slug), `${task.slug} is used twice`);
    taken.add(task.slug);
    assert.ok(TOOLS.some((tool) => tool.slug === task.tool), `${task.slug} points at a missing tool`);
  }
});

test("titles and descriptions fit a search result", () => {
  for (const page of [...TOOLS, ...TASKS]) {
    assert.ok((page.metaTitle + TITLE_SUFFIX).length <= 65, `${page.slug} title is ${(page.metaTitle + TITLE_SUFFIX).length} characters`);
    assert.ok(page.metaDescription.length >= 110, `${page.slug} description is short: ${page.metaDescription.length}`);
    assert.ok(page.metaDescription.length <= 160, `${page.slug} description is ${page.metaDescription.length} characters`);
  }
});

test("no two pages share a title, heading, description or intro", () => {
  const pages = [...TOOLS, ...TASKS];
  for (const field of ["metaTitle", "h1", "metaDescription", "intro", "name"] as const) {
    const seen = new Map<string, string>();
    for (const page of pages) {
      const other = seen.get(page[field]);
      assert.equal(other, undefined, `${page.slug} and ${other} have the same ${field}`);
      seen.set(page[field], page.slug);
    }
  }
});

test("each task page answers its own questions, not a copy of another page's", () => {
  const asked = new Map<string, string>();
  for (const page of [...TOOLS, ...TASKS]) {
    for (const item of page.faq) {
      const other = asked.get(item.question);
      assert.equal(other, undefined, `"${item.question}" is on both ${page.slug} and ${other}`);
      asked.set(item.question, page.slug);
    }
  }
  for (const task of TASKS) {
    assert.equal(task.steps.length, 3, `${task.slug} needs three steps`);
    assert.ok(task.faq.length >= 5, `${task.slug} has only ${task.faq.length} answers`);
  }
});
