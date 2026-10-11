import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createFeatureRequestStore, normalizeFeatureRequest } from "../feature-requests.mjs";
import { createApp } from "../app.mjs";

const issue = (number = 1) => ({
  number, html_url: `https://github.com/microsoft/azure-app-service-builder/issues/${number}`,
  title: "A useful feature", body: "### Customer problem\n\nA **public** use case.\n\n### Desired outcome\nSomething useful",
  created_at: "2026-10-11T12:00:00Z", state: "open",
  labels: [{ name: "enhancement" }, { name: "needs-triage" }],
  reactions: { "+1": 8, "-1": 2 }, comments: 3,
});
const json = (body, status = 200) => new Response(JSON.stringify(body), { status });

test("normalize only public feature issues, preserve counts and explicit triage states", () => {
  const normalized = normalizeFeatureRequest(issue());
  assert.equal(normalized.summary, "A public use case.");
  assert.equal(normalized.upvotes, 8);
  assert.equal(normalized.downvotes, 2);
  assert.equal(normalized.status, "Needs triage");
  assert.equal(normalizeFeatureRequest({ pull_request: {} }), null);
  assert.equal(normalizeFeatureRequest({ ...issue(), labels: [{ name: "bug" }] }), null);
  for (const [label, status] of [["duplicate", "Duplicate"], ["wontfix", "Not planned"]]) {
    assert.equal(normalizeFeatureRequest({ ...issue(), labels: [{ name: "enhancement" }, { name: label }] }).status, status);
  }
  assert.equal(normalizeFeatureRequest({ ...issue(), state: "closed", labels: [{ name: "enhancement" }] }).status, "Closed");
  for (const patch of [
    { html_url: "https://evil.example/issue" }, { number: -1 }, { state: "unknown" },
    { created_at: "invalid" }, { reactions: { "+1": "8", "-1": 2 } }, { comments: -1 },
    { labels: null }, { title: null },
  ]) assert.throws(() => normalizeFeatureRequest({ ...issue(), ...patch }));
});

test("feed follows pages, excludes PRs, coalesces and caches without credentials", async () => {
  let calls = 0; let time = 0;
  const store = createFeatureRequestStore({ now: () => time, fetcher: async (url, options) => {
    calls++;
    assert.equal(url.hostname, "api.github.com");
    assert.equal(url.searchParams.get("labels"), "enhancement");
    assert.equal(url.searchParams.get("state"), "all");
    assert.equal(options.redirect, "error");
    assert.equal(options.headers.Authorization, undefined);
    return json(calls === 1 ? Array.from({ length: 100 }, (_, i) => issue(i + 1)) : [issue(101), { pull_request: {} }]);
  } });
  const results = await Promise.all([store.read(), store.read()]);
  assert.equal(calls, 2);
  assert.equal(results[0].requests.length, 101);
  assert.equal(results[0].truncated, false);
  await store.read(); assert.equal(calls, 2);
  time = 300_001;
  await store.read(); assert.equal(calls, 3);
});

test("empty is real; pagination ceiling is explicit; upstream errors never become empty results", async () => {
  assert.equal((await createFeatureRequestStore({ fetcher: async () => json([]) }).read()).requests.length, 0);
  let pages = 0;
  const limited = await createFeatureRequestStore({ fetcher: async () => {
    const offset = pages++ * 100;
    return json(Array.from({ length: 100 }, (_, i) => issue(offset + i + 1)));
  } }).read();
  assert.equal(pages, 10); assert.equal(limited.truncated, true); assert.equal(limited.requests.length, 1000);
  for (const response of [
    () => json({}, 429), () => json({}, 503), () => json({}), () => new Response("invalid"),
    () => new Response("x".repeat(2 * 1024 * 1024 + 1)), () => { throw new Error("timeout"); },
  ]) {
    let calls = 0; let time = 0;
    const store = createFeatureRequestStore({ now: () => time, fetcher: async () => { calls++; return response(); } });
    await assert.rejects(store.read()); await assert.rejects(store.read()); assert.equal(calls, 1);
    time = 30_001; await assert.rejects(store.read()); assert.equal(calls, 2);
  }
});

test("HTTP feed uses existing read-only rate limit and explicit upstream failure", async t => {
  const featureRequestStore = { read: async () => ({ requests: [], truncated: false }) };
  const server = createApp({ store: { health: async () => {} }, slugs: ["article"], origin: "https://blog.example",
    featureRequestStore, maxRequests: 2 });
  server.listen(0, "127.0.0.1"); await once(server, "listening");
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}/api/feature-requests`;
  assert.equal((await fetch(url, { method: "POST" })).status, 405);
  assert.equal((await fetch(url)).status, 200);
  featureRequestStore.read = async () => { throw Error("private details"); };
  const failed = await fetch(url);
  assert.equal(failed.status, 503);
  assert.deepEqual(await failed.json(), { error: "feature_requests_unavailable" });
  assert.equal((await fetch(url)).status, 429);
});
