import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createApp } from "../app.mjs";
import { publishedPostSlugs } from "../published-posts.mjs";

test("a release-note and roadmap-only site starts without published articles", async t => {
  const slugs = publishedPostSlugs([
    { kind: "Release note", url: "/release-notes/november-update.html" },
    { kind: "Roadmap", url: "/roadmap.html?item=feature#feature-feature" },
  ]);
  assert.deepEqual(slugs, []);
  const requests = { requests: [{ number: 4, state: "open", status: "Open" }] };
  const counts = { comments: 3, reactions: 4 };
  const server = createApp({
    origin: "https://blog.example",
    slugs,
    store: { health: async () => {} },
    featureRequestStore: { read: async () => requests },
    voteStore: {
      health: async () => {},
      read: async () => [{ number: 4, upvotes: 1, downvotes: 0, vote: 0 }],
    },
    roadmapSlugs: ["feature"],
    roadmapEngagement: { read: async slug => {
      assert.equal(slug, "feature");
      return counts;
    } },
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  for (const [path, expected] of [
    ["health", { status: "ok" }],
    ["feature-requests", requests],
    ["feature-votes?issues=4", { votes: [{ number: 4, upvotes: 1, downvotes: 0, vote: 0 }] }],
    ["roadmap-engagement/feature", counts],
  ]) {
    const response = await fetch(`${base}/api/${path}`);
    assert.equal(response.status, 200, path);
    assert.deepEqual(await response.json(), expected);
  }
  for (const [path, method] of [
    ["views/unknown", "GET"],
    ["views/unknown", "POST"],
    ["engagement/unknown", "GET"],
    ["roadmap-engagement/unknown", "GET"],
  ]) {
    const response = await fetch(`${base}/api/${path}`, { method });
    assert.equal(response.status, 404, `${method} ${path}`);
    assert.deepEqual(await response.json(), { error: "article_not_found" });
  }
});

test("published article manifests still reject malformed and duplicate slugs", () => {
  for (const slugs of [["invalid/slug"], ["Uppercase"], [""], ["article", "article"]]) {
    assert.throws(() => createApp({ store: {}, slugs, origin: "https://blog.example" }),
      /Invalid published article manifest/);
  }
  assert.throws(() => publishedPostSlugs([{ kind: "Article", url: "/posts/invalid/slug.html" }]),
    /Invalid published article URL/);
  assert.throws(() => publishedPostSlugs([
    { kind: "Article", url: "/posts/article.html" },
    { kind: "Article", url: "/posts/article.html" },
  ]), /Duplicate published article slugs/);
});
