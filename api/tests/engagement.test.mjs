import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createEngagementStore } from "../engagement.mjs";
import { createApp } from "../app.mjs";

const config = { repository: "embr-devs/app-service-builder-blog-comments", category: "Announcements" };
const slugs = ["a-small-manifest"];
const payload = { discussion: { repository: { nameWithOwner: config.repository }, totalCommentCount: 7, reactionCount: 3 } };
const json = (data = payload, status = 200) => new Response(JSON.stringify(data), { status });

test("discussion totals use exact strict article mapping and cache/coalesce without credentials", async () => {
  let calls = 0;
  let time = 0;
  const store = createEngagementStore({ config, slugs, now: () => time, fetcher: async (url, options) => {
    calls++;
    assert.equal(url.origin, "https://giscus.app");
    assert.equal(url.searchParams.get("term"), "/posts/a-small-manifest.html");
    assert.equal(url.searchParams.get("repo"), config.repository);
    assert.equal(url.searchParams.get("category"), config.category);
    assert.equal(url.searchParams.get("strict"), "true");
    assert.equal(url.searchParams.get("first"), "1");
    assert.equal(options.headers.Authorization, undefined);
    assert.equal(options.method, undefined);
    assert.equal(options.redirect, "error");
    return json();
  } });
  const results = await Promise.all(Array.from({ length: 6 }, () => store.read(slugs[0])));
  assert.ok(results.every(result => result.comments === 7 && result.reactions === 3));
  assert.equal(calls, 1);
  await store.read(slugs[0]);
  assert.equal(calls, 1);
  time = 300_001;
  await store.read(slugs[0]);
  assert.equal(calls, 2);
  assert.throws(() => store.read("draft"));
});

test("only a confirmed absent thread is zero; errors and invalid totals fail with a short cooldown", async () => {
  for (const [body, status] of [
    [{ error: "Discussion not found" }, 404],
    [payload, 200],
  ]) {
    const store = createEngagementStore({ config, slugs, fetcher: async () => json(body, status) });
    assert.deepEqual(await store.read(slugs[0]), status === 404 ? { comments: 0, reactions: 0 } : { comments: 7, reactions: 3 });
  }
  for (const response of [
    () => json({ error: "Other failure" }, 404),
    () => json({}, 429),
    () => json({}, 503),
    () => json({ discussion: { ...payload.discussion, totalCommentCount: -1 } }),
    () => json({ discussion: { ...payload.discussion, reactionCount: "3" } }),
    () => json({ discussion: { ...payload.discussion, repository: { nameWithOwner: "wrong/repo" } } }),
    () => new Response("x".repeat(128 * 1024 + 1)),
    () => new Response("not JSON"),
    () => { throw new Error("timeout"); },
  ]) {
    let calls = 0;
    let time = 0;
    const store = createEngagementStore({ config, slugs, now: () => time, fetcher: async () => { calls++; return response(); } });
    await assert.rejects(store.read(slugs[0]));
    await assert.rejects(store.read(slugs[0]));
    assert.equal(calls, 1);
    time = 30_001;
    await assert.rejects(store.read(slugs[0]));
    assert.equal(calls, 2);
  }
});

test("engagement HTTP endpoint is read-only, allowlisted, rate-limited and explicit on upstream failure", async (t) => {
  const engagement = { read: async () => ({ comments: 7, reactions: 3 }) };
  const store = { health: async () => {}, record: async () => { throw new Error("Must not record"); } };
  const server = createApp({ store, engagement, slugs, origin: "https://blog.example", maxRequests: 3 });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}/api/engagement/${slugs[0]}`;
  assert.deepEqual(await (await fetch(url)).json(), { comments: 7, reactions: 3 });
  assert.equal((await fetch(url, { method: "POST" })).status, 405);
  assert.equal((await fetch(url.replace(slugs[0], "draft"))).status, 404);
  engagement.read = async () => { throw new Error("private-upstream-details"); };
  const failed = await fetch(url);
  assert.equal(failed.status, 503);
  assert.deepEqual(await failed.json(), { error: "engagement_unavailable" });
  await fetch(url);
  assert.equal((await fetch(url)).status, 429);
});
