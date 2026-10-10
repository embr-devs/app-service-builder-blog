import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import ts from "typescript";
import { z } from "astro/zod";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const items = JSON.parse(await read("src/content/roadmap.json"));
const search = ts.transpileModule(await read("src/lib/search.ts"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
const compiled = ts.transpileModule(await read("src/scripts/roadmap.ts"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;

test("the 27 review items use unique permanent IDs, public-safe content, and no invented completions or availability", () => {
  assert.equal(items.length, 27);
  assert.equal(new Set(items.map(item => item.id)).size, 27);
  assert.equal(new Set(items.map(item => item.number)).size, 27);
  for (const item of items) {
    assert.ok(Number.isSafeInteger(item.number) && item.number > 0);
    assert.match(item.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.notEqual(item.id, "completed");
    assert.ok(item.title && item.summary && item.description && item.rationale);
    assert.equal(item.availability, "Not yet available");
    assert.notEqual(item.provisional, false);
    assert.notEqual(item.workflow, "Done");
    assert.doesNotMatch(JSON.stringify(item), /https?:\/\/|coreai-microsoft|dev\.azure\.com/);
  }
});

test("roadmap schema reserves history routes, validates dates and requires completion evidence", async () => {
  const compiled = ts.transpileModule(await read("src/content.config.ts"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exports = {};
  runInNewContext(compiled, { exports, require: (name) => {
    if (name === "astro:content") return { defineCollection: options => options };
    if (name === "astro/zod") return { z };
    if (name === "astro/loaders") return { glob() {}, file() {} };
    return { isAuthorId: () => true, isTopicId: () => true };
  } });
  const schema = exports.collections.roadmap.schema;
  assert.equal(schema.safeParse(items[0]).success, true);
  for (const override of [
    { id: "completed" }, { id: "../bad" }, { number: 0 }, { number: -1 }, { number: 1.5 },
    { number: undefined }, { number: Number.MAX_SAFE_INTEGER + 1 }, { workflow: "Done" },
    { workflow: "Done", completedDate: "2026-02-30" },
    { workflow: "Approved" }, { workflow: "Under review" }, { availability: "Unknown" }, { publicLink: "http://example.com" },
  ]) assert.equal(schema.safeParse({ ...items[0], ...override }).success, false);
  assert.equal(schema.safeParse({ ...items[0], workflow: "Done", completedDate: "2026-10-10", availability: "Private preview" }).success, true);
  assert.equal(items.filter(item => item.workflow === "Backlog").length, 10);
  assert.ok(items.every(item => ["Backlog", "In progress", "Done"].includes(item.workflow)));
});

test("item numbers are stored identifiers and duplicates fail even when a duplicate is a draft", async () => {
  const source = ts.transpileModule(await read("src/lib/roadmap.ts"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  let records = [
    { id: "later", data: { number: 21, title: "Z later", workflow: "Backlog" } },
    { id: "earlier", data: { number: 3, title: "A earlier", workflow: "Done" } },
  ];
  const exports = {};
  runInNewContext(source, { exports, require: () => ({ getCollection: async () => records }) });
  const result = await exports.getRoadmap();
  assert.deepEqual(Array.from(result, item => item.data.number), [3, 21]);
  records = [...records, { id: "duplicate", data: { number: 21, draft: true, title: "Duplicate" } }];
  await assert.rejects(exports.getRoadmap(), /Duplicate roadmap item number: 21/);
});
test("completion sorting depends on completion dates and stable IDs, not edits or release stage", async () => {
  const source = (await read("src/lib/roadmap.ts")).replace("import.meta", "({env:{}})");
  const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exports = {};
  runInNewContext(compiled, { exports, require: () => ({ getCollection: async () => [] }) });
  assert.equal(exports.roadmapUrl("custom-domains"), "/roadmap.html?item=custom-domains#feature-custom-domains");
  assert.equal(exports.roadmapDiscussionKey("custom-domains"), "/roadmap/custom-domains.html");
  const make = (id, completedDate, workflow = "Done") => ({ id, data: { completedDate, workflow, availability: "Private preview" } });
  const result = exports.completedItems([make("z", "2026-10-08"), make("b", "2026-10-09"), make("a", "2026-10-09"), make("moved", "2026-10-10", "In progress")]);
  assert.deepEqual(Array.from(result, item => item.id), ["a", "b", "z"]);
});

function fixture(historyPage = false) {
  const events = {};
  const input = { value: "", addEventListener: (type, fn) => { events[`input:${type}`] = fn; }, focus() {} };
  const select = { value: "", options: [{ value: "" }, { value: "GA" }], addEventListener: (type, fn) => { events[`select:${type}`] = fn; } };
  const form = { hidden: true, querySelector: selector => selector.startsWith("input") ? input : select, addEventListener: (type, fn) => { events[`form:${type}`] = fn; } };
  const result = {};
  const cards = Array.from({ length: 14 }, (_, i) => ({
    hidden: i >= 10, dataset: { title: i === 13 ? "Older unique feature" : "New feature", summary: "Testing", availability: i % 2 ? "GA" : "Private preview" },
  }));
  const count = {};
  const empty = {};
  const column = { dataset: { workflow: "Done" }, querySelectorAll: () => cards, querySelector: selector => selector === "[data-column-count]" ? count : empty };
  const root = { hasAttribute: () => historyPage, querySelector: selector => selector === "[data-roadmap-form]" ? form : result, querySelectorAll: () => [column] };
  const exports = {};
  runInNewContext(search, { exports });
  runInNewContext(compiled, { exports: {}, require: () => exports, document: { querySelector: () => root }, location: { search: "", href: "https://blog.example/roadmap.html" }, URL, URLSearchParams, window: { history: { replaceState() {} }, addEventListener() {} } });
  return { events, input, select, form, result, cards, count, empty };
}

test("the board caps Done after filtering, exposes older matching completions, and clears filters", () => {
  const f = fixture();
  assert.equal(f.form.hidden, false);
  assert.equal(f.cards.filter(card => !card.hidden).length, 10);
  assert.equal(f.count.textContent, "14");
  f.input.value = "older unique";
  f.events["input:input"]();
  assert.equal(f.cards.filter(card => !card.hidden).length, 1);
  assert.equal(f.cards[13].hidden, false);
  f.input.value = "does not exist";
  f.events["input:input"]();
  assert.equal(f.empty.hidden, false);
  f.events["form:reset"]({ preventDefault() {} });
  assert.equal(f.cards.filter(card => !card.hidden).length, 10);
  f.select.value = "GA";
  f.events["select:change"]();
  assert.equal(f.cards.filter(card => !card.hidden).length, 7);
  assert.equal(f.cards[13].hidden, false);
});

test("completed history is not capped and availability remains independent of workflow", () => {
  const f = fixture(true);
  assert.equal(f.cards.filter(card => !card.hidden).length, 14);
  f.select.value = "GA";
  f.events["select:change"]();
  assert.equal(f.cards.filter(card => !card.hidden).length, 7);
});

test("homepage covers featured and both recent card shapes, and search cannot publish drafts", async () => {
  const homepage = await read("src/pages/index.astro");
  assert.match(homepage, /!featured\.data\.draft &&[\s\S]*?<ArticleViews slug=\{featured\.id\} readOnly/);
  assert.match(homepage, /<PostCard post=\{post\} showViews/);
  assert.match(homepage, /<PostCard post=\{post\} variant="row" showViews/);
  const index = await read("src/pages/search-index.json.ts");
  assert.match(index, /filter\(\(post\) => !post\.data\.draft\)/);
  const roadmap = await read("src/lib/roadmap.ts");
  assert.match(roadmap, /!data\.draft/);
  assert.match(roadmap, /b\.data\.completedDate/);
  const detail = await read("src/components/RoadmapDetails.astro");
  assert.match(detail, /ArticleComments postPath=\{roadmapDiscussionKey\(item\.id\)\}/);
  const staging = await read("scripts/stage-api.mjs");
  assert.match(staging, /entry\.kind === "Roadmap"/);
  assert.match(staging, /match\[1\] === "completed"/);
  const panel = await read("src/components/RoadmapPanel.astro");
  assert.doesNotMatch(panel, /data-panel-permalink|Open feature page/);
  assert.match(panel, /<noscript>/);
  const favicon = await read("public/assets/brand/blog-book.svg");
  assert.doesNotMatch(favicon, /<image|href=/);
});
