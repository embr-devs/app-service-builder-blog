import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { withBasePath } from "../src/lib/base-path.mjs";

const source = await readFile(new URL("../src/scripts/engagement.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;

async function run({ hostname = "blog.example", enabled = true, ok = true, kind = "article", response = { comments: 1, reactions: 3 }, base = "/" } = {}) {
  const calls = [];
  const warnings = [];
  const counters = ["first", "second", "third"].map(slug => {
    const parts = { "[data-comment-count]": {}, "[data-reaction-count]": {}, "[data-engagement-status]": { hidden: true } };
    return { dataset: { slug, kind, enabled: String(enabled) }, hidden: true, querySelector: selector => parts[selector], parts };
  });

  let active = 0;
  let maxActive = 0;
  runInNewContext(compiled, {
    exports: {}, require: () => ({ sitePath: path => withBasePath(path, base) }),
    document: { querySelectorAll: () => counters }, location: { hostname }, AbortSignal,
    fetch: async (...args) => {
      calls.push(args);
      maxActive = Math.max(maxActive, ++active);
      await new Promise(resolve => setImmediate(resolve));
      active--;
      return { ok, status: ok ? 200 : 503, json: async () => response };
    },
    console: { warn: (...args) => warnings.push(args) },
  });
  for (let i = 0; i < 5; i++) await new Promise(resolve => setImmediate(resolve));
  return { calls, warnings, counters, maxActive };
}

test("prefixed article and roadmap engagement remain read-only", async () => {
  for (const kind of ["article", "roadmap"]) {
    const fixture = await run({ base: "/blog/", kind });
    const endpoint = kind === "roadmap" ? "roadmap-engagement" : "engagement";
    assert.ok(fixture.calls.every(call => call[0].startsWith(`/blog/api/${endpoint}/`) && call[1].body === undefined));
  }
});

test("roadmap counts use their own read-only endpoint and the same bounded queue", async () => {
  const fixture = await run({ kind: "roadmap" });
  assert.equal(fixture.maxActive, 2);
  assert.ok(fixture.calls.every(call => call[0].startsWith("/api/roadmap-engagement/") && call[1].method === undefined && call[1].body === undefined));
});

test("archive engagement displays all comments/reactions with bounded read-only requests", async () => {
  const fixture = await run();
  assert.equal(fixture.calls.length, 3);
  assert.equal(fixture.maxActive, 2);
  assert.ok(fixture.calls.every(call => call[0].startsWith("/api/engagement/") && call[1].body === undefined && call[1].method === undefined));
  for (const counter of fixture.counters) {
    assert.equal(counter.hidden, false);
    assert.equal(counter.parts["[data-comment-count]"].textContent, "1 comment");
    assert.equal(counter.parts["[data-reaction-count]"].textContent, "3 reactions");
  }
});

test("engagement is disabled locally, and failures do not fabricate zero counts", async () => {
  for (const options of [{ hostname: "localhost" }, { enabled: false }]) {
    assert.equal((await run(options)).calls.length, 0);
  }
  for (const options of [{ ok: false }, { response: { comments: -1, reactions: 0 } }, { response: { comments: 0, reactions: "3" } }]) {
    const fixture = await run(options);
    assert.equal(fixture.warnings.length, 3);
    assert.ok(fixture.counters.every(counter => counter.parts["[data-engagement-status]"].textContent === "Comments & reactions unavailable"));
  }
});

test("only published archive cards show engagement and backend uses shared comments configuration", async () => {
  const card = await readFile(new URL("../src/components/PostCard.astro", import.meta.url), "utf8");
  assert.match(card, /showViews && isPostPublished\(post\.data\) && <ArticleEngagement/);
  const component = await readFile(new URL("../src/components/ArticleEngagement.astro", import.meta.url), "utf8");
  assert.match(component, /#comments-heading/);
  const staging = await readFile(new URL("../scripts/stage-api.mjs", import.meta.url), "utf8");
  assert.match(staging, /cp\("src\/config\/comments\.json", resolve\(api, "comments-config\.json"\)\)/);
});
