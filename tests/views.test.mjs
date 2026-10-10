import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const source = await readFile(new URL("../src/scripts/views.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText;

async function run({ enabled = true, hostname = "blog.example", blocked = false, response = { views: 12 }, ok = true } = {}) {
  const calls = [];
  const warnings = [];
  const counter = { dataset: { slug: "a-small-manifest", enabled: String(enabled) }, hidden: true };
  let saved;
  runInNewContext(compiled, {
    document: { querySelector: () => counter }, location: { hostname },
    sessionStorage: {
      getItem() { if (blocked) throw new Error("blocked"); return saved; },
      setItem(_key, value) { saved = value; },
    },
    crypto: { randomUUID: () => "b70f7b6a-e94d-4cb2-8e53-72c28c08e369" },
    AbortSignal,
    fetch: async (...args) => { calls.push(args); return { ok, status: ok ? 200 : 503, json: async () => response }; },
    console: { warn: (...args) => warnings.push(args) },
  });
  await new Promise((resolve) => setImmediate(resolve));
  return { calls, warnings, counter, saved };
}

test("published hosted article records a session and displays the actual total", async () => {
  const fixture = await run();
  assert.equal(fixture.calls[0][0], "/api/views/a-small-manifest");
  assert.equal(fixture.calls[0][1].method, "POST");
  assert.equal(JSON.parse(fixture.calls[0][1].body).session, fixture.saved);
  assert.equal(fixture.counter.textContent, "12 views");
  assert.equal(fixture.counter.hidden, false);
});

test("local previews and disabled builds never record views", async () => {
  for (const options of [{ enabled: false }, { hostname: "localhost" }, { hostname: "127.0.0.1" }]) {
    const fixture = await run(options);
    assert.equal(fixture.calls.length, 0);
    assert.equal(fixture.counter.hidden, true);
  }
});

test("blocked session storage reads without inflating counts; failures never become zero", async () => {
  const readOnly = await run({ blocked: true });
  assert.equal(readOnly.calls[0][1].method, "GET");
  assert.equal(readOnly.warnings.length, 1);
  for (const options of [{ ok: false }, { response: { views: "12" } }, { response: { views: -1 } }]) {
    const fixture = await run(options);
    assert.equal(fixture.counter.textContent, "Views unavailable");
    assert.equal(fixture.warnings.length, 1);
  }
});

test("drafts omit view tracking and API manifest comes only from built public routes", async () => {
  const article = await readFile(new URL("../src/pages/posts/[slug].astro", import.meta.url), "utf8");
  assert.match(article, /!post\.data\.draft && <ArticleViews/);
  const staging = await readFile(new URL("../scripts/stage-api.mjs", import.meta.url), "utf8");
  assert.match(staging, /readdir\(resolve\(output, "posts"\)\)/);
  const manifest = await readFile(new URL("../builder.yaml", import.meta.url), "utf8");
  const web = manifest.split("  - name: api")[1];
  assert.ok(web);
  assert.ok(!web.includes("output:"), "Builder compute output is always DESTINATION_DIR, not a scalar output.");
  assert.match(web, /start: node api\/server\.mjs/);
});
