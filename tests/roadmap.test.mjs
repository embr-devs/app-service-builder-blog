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

test("all 27 items have reviewed scope, confirmed states, unique permanent IDs, and public-safe content", () => {
  assert.equal(items.length, 27);
  assert.equal(new Set(items.map(item => item.id)).size, 27);
  assert.equal(new Set(items.map(item => item.number)).size, 27);
  for (const item of items) {
    assert.ok(Number.isSafeInteger(item.number) && item.number > 0);
    assert.match(item.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.notEqual(item.id, "completed");
    assert.ok(item.title && item.summary && item.description && item.rationale);
    assert.equal(item.provisional, false);
    if (["static-site-deployment", "web-app-deployment", "api-deployment", "full-stack-deployment", "github-repositories", "builder-portal", "deployment-history", "build-logs", "cpu-memory-autoscaling"].includes(item.id)) {
      assert.equal(item.availability, "Private preview");
      assert.equal(item.provisional, false);
      assert.equal(item.workflow, "Done");
      assert.equal(item.completedDate, "2026-10-12");
    } else if (["command-line", "github-copilot", "azure-resources", "rollback-recovery", "scale-to-zero"].includes(item.id)) {
      assert.equal(item.availability, "Private preview");
      assert.equal(item.provisional, false);
      assert.equal(item.workflow, "In progress");
      assert.equal(item.completedDate, undefined);
    } else if (["github-actions", "guided-setup", "runtime-logs", "github-sign-in", "entra-sign-in", "service-connections", "managed-identity", "pull-request-previews", "enterprise-managed-users", "key-vault-secrets"].includes(item.id)) {
      assert.equal(item.availability, "Not yet available");
      assert.equal(item.provisional, false);
      assert.equal(item.workflow, "In progress");
    } else if (["application-metrics", "custom-domains", "application-secrets"].includes(item.id)) {
      assert.equal(item.availability, "Not yet available");
      assert.equal(item.provisional, false);
      assert.equal(item.workflow, "Backlog");
    } else {
      assert.fail(`Roadmap item has no reviewed state assertion: ${item.id}`);
    }
    assert.doesNotMatch(JSON.stringify(item), /https?:\/\/|coreai-microsoft|dev\.azure\.com/);
  }
});

test("GitHub Actions has confirmed scope, in-progress status, and not-yet-available access", () => {
  const item = items.find(item => item.id === "github-actions");
  assert.equal(item.workflow, "In progress");
  assert.equal(item.availability, "Not yet available");
  assert.equal(item.provisional, false);
  assert.equal(item.completedDate, undefined);
});

test("review notices depend on provisional items, not availability or work status", async () => {
  const page = await read("src/pages/roadmap.astro");
  assert.match(page, /items\.some\(\(\{ data \}\) => data\.provisional\) && <aside class="roadmap-review"/);
  const details = await read("src/components/RoadmapDetails.astro");
  assert.match(details, /item\.data\.provisional && <aside class="roadmap-review"/);
});

test("source-aligned scope distinguishes investigations, supported surfaces, and shared authentication work", () => {
  const byId = new Map(items.map(item => [item.id, item]));
  assert.match(byId.get("guided-setup").title, /builder\.yaml/);
  assert.match(byId.get("guided-setup").description, /investigates/);
  assert.match(byId.get("github-copilot").title, /app canvas/);
  assert.match(byId.get("azure-resources").title, /Azure Resource Manager/);
  assert.match(byId.get("application-secrets").description, /inline\/read-only/);
  for (const id of ["github-sign-in", "entra-sign-in"]) {
    assert.equal(byId.get(id).workflow, "In progress");
    assert.equal(byId.get(id).availability, "Not yet available");
    assert.match(byId.get(id).rationale, /shared built-in application authentication/);
  }
  const evaluation = byId.get("key-vault-secrets");
  assert.match(evaluation.title, /^Evaluate /);
  assert.match(evaluation.description, /not a commitment/);
  assert.equal(evaluation.workflow, "In progress");
  assert.equal(evaluation.availability, "Not yet available");
  assert.equal(evaluation.provisional, false);
  assert.notEqual(byId.get("enterprise-managed-users").draft, true);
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
  for (const item of items) assert.equal(schema.safeParse(item).success, true, item.id);
  for (const override of [
    { id: "completed" }, { id: "../bad" }, { number: 0 }, { number: -1 }, { number: 1.5 },
    { number: undefined }, { number: Number.MAX_SAFE_INTEGER + 1 }, { workflow: "Done", completedDate: undefined },
    { workflow: "Done", completedDate: "2026-02-30" },
    { workflow: "Approved" }, { workflow: "Under review" }, { availability: "Unknown" }, { publicLink: "http://example.com" },
  ]) assert.equal(schema.safeParse({ ...items[0], ...override }).success, false);
  assert.equal(schema.safeParse({ ...items[0], workflow: "Done", completedDate: "2026-10-10", availability: "Private preview" }).success, true);
  assert.equal(items.filter(item => item.workflow === "Backlog").length, 3);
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
  f.input.value = "does not exist";
  f.events["input:input"]();
  assert.equal(f.empty.hidden, false);
  assert.match(f.empty.textContent, /No completed items match your filters/);
  f.events["form:reset"]({ preventDefault() {} });
  assert.equal(f.cards.filter(card => !card.hidden).length, 14);
  assert.equal(f.empty.hidden, true);
});

test("completed work has a dedicated list with filter and feature-panel contracts", async () => {
  const page = await read("src/pages/roadmap/completed.astro");
  assert.match(page, /<ol class="completed-list" role="list">/);
  assert.match(page, /<RoadmapHistoryRow item=\{item\}/);
  assert.match(page, /<RoadmapFilters history/);
  assert.match(page, /<RoadmapPanel items=\{items\}/);
  assert.doesNotMatch(page, /completed-grid|history-count|<RoadmapCard/);
  const row = await read("src/components/RoadmapHistoryRow.astro");
  for (const attribute of ["data-roadmap-card", "data-title", "data-summary", "data-availability", "data-workflow", "data-completed", "data-id"]) {
    assert.ok(row.includes(attribute), attribute);
  }
  assert.match(row, /href=\{roadmapUrl\(item\.id\)\}/);
  assert.match(row, /<time datetime=\{item\.data\.completedDate\}/);
  assert.match(row, /item\.data\.provisional && " \(provisional\)"/);
  assert.match(row, /<ArticleEngagement slug=\{item\.id\} kind="roadmap"/);
  const filters = await read("src/components/RoadmapFilters.astro");
  assert.match(filters, /!history && <p class="roadmap-legend"/);
  const styles = await read("src/styles/discovery.css");
  assert.match(styles, /\.completed-row \{ position: relative;/);
  assert.match(styles, /\.completed-row h3 a::after \{ content: ""; position: absolute; inset: 0; cursor: pointer;/);
  assert.match(styles, /\.completed-row:has\(h3 a:focus-visible\) \{ outline: 2px solid var\(--violet\)/);
  assert.match(styles, /\.completed-row \.article-engagement a \{ position: relative; z-index: 1;/);
});

test("roadmap and completed work have explicit two-way view navigation", async () => {
  const views = await read("src/components/RoadmapViews.astro");
  assert.match(views, /<nav class="roadmap-views" aria-label="Roadmap views"/);
  assert.match(views, /href="\/roadmap\.html" aria-current=\{view === "all" \? "page" : undefined\}>All items/);
  assert.match(views, /href="\/roadmap\/completed\.html" aria-current=\{view === "completed" \? "page" : undefined\}>Completed work/);
  const board = await read("src/pages/roadmap.astro");
  const history = await read("src/pages/roadmap/completed.astro");
  assert.match(board, /<RoadmapViews view="all"/);
  assert.match(history, /<RoadmapViews view="completed"/);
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
