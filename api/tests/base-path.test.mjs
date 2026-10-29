import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer, request } from "node:http";
import { test } from "node:test";
import { createApp } from "../app.mjs";
import { withoutBasePath } from "../../src/lib/base-path.mjs";

test("a path-stripping proxy preserves queries, methods, bodies, Origin checks, and root health", async t => {
  const writes = [];
  const upstreamPaths = [];
  const api = createApp({
    origin: "https://builder.appservice.azure.com",
    slugs: ["article"],
    store: { health: async () => {}, read: async () => 7, record: async (slug, session) => {
      writes.push({ slug, session });
      return { views: 8, counted: true };
    } },
    featureRequestStore: { read: async () => ({ requests: [{ number: 4, state: "open", status: "Open" }] }) },
    voteStore: { health: async () => {}, read: async numbers => numbers.map(number => ({ number, upvotes: 1, downvotes: 0, vote: 0 })),
      set: async (number, _voter, vote) => ({ number, upvotes: 1, downvotes: 0, vote }) },
    engagement: { read: async () => ({ comments: 1, reactions: 2 }) },
    roadmapSlugs: ["feature"],
    roadmapEngagement: { read: async () => ({ comments: 3, reactions: 4 }) },
  });
  api.prependListener("request", req => upstreamPaths.push(req.url));
  api.listen(0, "127.0.0.1");
  await once(api, "listening");
  t.after(() => new Promise(resolve => api.close(resolve)));
  const upstream = `http://127.0.0.1:${api.address().port}`;
  const proxy = createServer((req, res) => {
    const url = new URL(req.url, "http://local.test");
    const path = withoutBasePath(url.pathname, "/blog/");
    if (path === undefined) { res.writeHead(404); res.end(); return; }
    const forward = request(`${upstream}${path}${url.search}`, { method: req.method, headers: req.headers }, response => {
      res.writeHead(response.statusCode, response.headers);
      response.pipe(res);
    });
    forward.on("error", error => { res.destroy(error); });
    req.pipe(forward);
  });
  proxy.listen(0, "127.0.0.1");
  await once(proxy, "listening");
  t.after(() => new Promise(resolve => proxy.close(resolve)));
  const publicUrl = `http://127.0.0.1:${proxy.address().port}/blog`;
  assert.equal((await fetch(`${upstream}/api/health`)).status, 200);
  assert.equal((await fetch(`${publicUrl}/api/health`)).status, 200);
  assert.deepEqual(await (await fetch(`${publicUrl}/api/views/article`)).json(), { views: 7 });
  assert.deepEqual(await (await fetch(`${publicUrl}/api/feature-votes?issues=4,5`)).json(),
    { votes: [{ number: 4, upvotes: 1, downvotes: 0, vote: 0 }, { number: 5, upvotes: 1, downvotes: 0, vote: 0 }] });
  assert.ok(upstreamPaths.includes("/api/feature-votes?issues=4,5"));
  for (const [endpoint, counts] of [["engagement/article", { comments: 1, reactions: 2 }],
    ["roadmap-engagement/feature", { comments: 3, reactions: 4 }]]) {
    assert.deepEqual(await (await fetch(`${publicUrl}/api/${endpoint}`)).json(), counts);
  }
  const session = randomUUID();
  const post = headers => fetch(`${publicUrl}/api/views/article`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify({ session }),
  });
  assert.equal((await post({ Origin: "https://builder.appservice.azure.com" })).status, 200);
  assert.deepEqual(writes, [{ slug: "article", session }]);
  assert.equal((await post({ Origin: "https://evil.example", "X-Forwarded-Host": "builder.appservice.azure.com",
    "X-Forwarded-Proto": "https" })).status, 403);
  assert.equal(writes.length, 1);
  const vote = await fetch(`${publicUrl}/api/feature-votes/4`, {
    method: "POST",
    headers: { Origin: "https://builder.appservice.azure.com", "Content-Type": "application/json", "X-Blog-Voter": randomUUID() },
    body: JSON.stringify({ vote: 1 }),
  });
  assert.equal(vote.status, 200);
  assert.equal(vote.headers.get("location"), null);
});
