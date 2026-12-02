import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import ts from "typescript";
import { z } from "astro/zod";
import { parsePostPath, postSlugForDate } from "../src/lib/post-paths.ts";
import { postDiscussionKey, postUrl } from "../src/lib/format.ts";
import { publishedPostSlugs } from "../api/published-posts.mjs";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const compile = (source) => ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;

test("post folders use publication year/month and a stable slug independently of Markdown format", () => {
  for (const extension of ["md", "mdx"]) {
    const path = `2026/11/introducing-app-service-builder/index.${extension}`;
    assert.deepEqual(parsePostPath(path), { year: 2026, month: 11, slug: "introducing-app-service-builder" });
    const slug = postSlugForDate(path, new Date("2026-11-17T00:00:00Z"));
    assert.equal(postUrl(slug), "/posts/introducing-app-service-builder.html");
    assert.equal(postDiscussionKey(slug), "/posts/introducing-app-service-builder.html");
  }
  assert.throws(() => postSlugForDate("2026/10/article/index.md", new Date("2026-11-17")), /must match/);
  assert.throws(() => postSlugForDate("2025/11/article/index.md", new Date("2026-11-17")), /must match/);
  for (const path of [
    "article.md", "2026/1/article/index.md", "2026/00/article/index.md", "2026/13/article/index.md",
    "2026/11/UPPER/index.md", "2026/11/bad--slug/index.md", "2026/11/article/other.md",
    "2026/11/article/media/index.md", "../2026/11/article/index.md", "2026/11/../index.md",
    "2026/11/article/index.md/extra",
  ]) assert.throws(() => parsePostPath(path), /Invalid/);
});

test("content IDs retain the full source path and covers require local SVGs or JPEGs and meaningful alt text", async () => {
  const exports = {};
  runInNewContext(compile(await read("src/content.config.ts")), { exports, require: (name) => {
    if (name === "astro:content") return { defineCollection: options => options };
    if (name === "astro/zod") return { z };
    if (name === "astro/loaders") return { glob: options => options, file() {} };
    return { isAuthorId: () => true, isTopicId: () => true };
  } });
  const { loader, schema: createSchema } = exports.collections.posts;
  assert.equal(loader.generateId({ entry: "2026/11/article/index.md", data: { slug: "override" } }), "2026/11/article/index.md");
  const schema = createSchema({ image: () => z.string().transform(src => ({ src, width: 960, height: 680, format: "svg" })) });
  const metadata = { title: "Article", summary: "Summary", date: "2026-11-17", author: "jordan-selig", tags: ["engineering"], draft: true };
  assert.equal(schema.safeParse(metadata).success, true);
  assert.equal(schema.parse({ ...metadata, image: { src: "./media/cover.svg", alt: "Source becomes a running app." } }).image.src.src, "./media/cover.svg");
  assert.equal(schema.parse({ ...metadata, image: { src: "./media/episode-thumbnail.jpg", alt: "Episode thumbnail.", caption: "Source channel." } }).image.caption, "Source channel.");
  assert.equal(schema.safeParse({ ...metadata, image: { src: "./media/episode-thumbnail.jpg", alt: "Episode thumbnail.", caption: " " } }).success, false);
  for (const image of [
    "manifest", { src: "./media/cover.svg", alt: " " }, { src: "./media/cover.svg" },
    ...["https://example.com/cover.svg", "/assets/cover.svg", "../other/media/cover.svg",
      "./media/../cover.svg", "./media/cover.png", "https://example.com/cover.jpg",
      "/assets/cover.jpg", "../other/media/cover.jpg", "./media/../cover.jpg"].map(src => ({ src, alt: "Cover" })),
  ]) assert.equal(schema.safeParse({ ...metadata, image }).success, false);

  const cover = { src: "./media/cover.svg", alt: "Source becomes a running app." };
  const published = { ...metadata, draft: false, image: cover, summary: "s".repeat(50) };
  assert.equal(schema.safeParse(published).success, true);
  assert.equal(schema.safeParse({ ...published, summary: "s".repeat(220) }).success, true);
  for (const [change, path] of [
    [{ image: undefined }, "image"], [{ summary: "Too short." }, "summary"],
    [{ summary: "s".repeat(221) }, "summary"], [{ summary: `  ${"s".repeat(49)}  ` }, "summary"],
  ]) {
    const result = schema.safeParse({ ...published, ...change });
    assert.equal(result.success, false);
    assert.deepEqual(result.error.issues.map(issue => issue.path.join(".")), [path]);
    assert.equal(schema.safeParse({ ...published, ...change, draft: true }).success, true, "Drafts stay permissive.");
  }
  const { draft, ...implicit } = published;
  assert.equal(schema.safeParse({ ...implicit, image: undefined }).success, false, "Omitted draft means published.");
});

test("nested posts retain source IDs for rendering and reject global slug collisions even among drafts", async () => {
  let entries = [
    { id: "2026/11/z-post/index.md", data: { date: new Date("2026-11-17"), draft: false } },
    { id: "2026/11/a-post/index.mdx", data: { date: new Date("2026-11-17"), draft: false } },
    { id: "2026/10/older/index.md", data: { date: new Date("2026-10-17"), draft: false } },
    { id: "2026/11/unfinished/index.md", data: { date: new Date("2026-11-18"), draft: true } },
  ];
  const exports = {};
  const env = {};
  const source = (await read("src/lib/posts.ts")).replace("import.meta.env.DEV", "true");
  runInNewContext(compile(source), { exports, process: { env }, require: (name) => {
    if (name === "astro:content") return { getCollection: async () => entries };
    if (name === "./post-paths") return { postSlugForDate };
    if (name === "../data/authors") return { authors: {} };
    return {};
  } });
  const posts = await exports.getPosts();
  assert.deepEqual(Array.from(posts, post => post.slug), ["a-post", "z-post", "older"]);
  assert.equal(posts[0].id, "2026/11/a-post/index.mdx");
  env.BLOG_PREVIEW_DRAFTS = "1";
  assert.equal((await exports.getPosts())[0].slug, "unfinished");
  entries.push({ id: "2025/11/a-post/index.md", data: { date: new Date("2025-11-17"), draft: true } });
  await assert.rejects(exports.getPosts(), /Duplicate post route: a-post/);
  entries = [{ id: "2026/10/mismatch/index.md", data: { date: new Date("2026-11-17"), draft: true } }];
  await assert.rejects(exports.getPosts(), /must match/);
});

test("API allowlists use stable slugs for root and prefixed builds, including an empty article collection", () => {
  assert.deepEqual(publishedPostSlugs([{ kind: "Roadmap", url: "/roadmap.html?item=test#feature-test" }]), []);
  for (const base of ["/", "/blog/", "/builder/blog/"]) {
    assert.deepEqual(publishedPostSlugs([
      { kind: "Article", url: `${base}posts/z-post.html` },
      { kind: "Article", url: `${base}posts/a-post.html` },
    ]), ["a-post", "z-post"]);
  }
  assert.throws(() => publishedPostSlugs(null), /Missing/);
  assert.throws(() => publishedPostSlugs([
    { kind: "Article", url: "/posts/same.html" }, { kind: "Article", url: "/blog/posts/same.html" },
  ]), /Duplicate/);
  for (const url of [
    "/posts/2026/11/article/index.html", "/posts/UPPER.html", "/posts/article.html?draft=1",
    "https://example.com/posts/article.html", "//example.com/posts/article.html",
  ]) assert.throws(() => publishedPostSlugs([{ kind: "Article", url }]), /Invalid/);
});

test("CI accepts empty article allowlists while retaining array and draft guards", async () => {
  const workflow = await read(".github/workflows/validate.yml");
  const command = workflow.match(/node -e '([^']+)' "\$api_destination\/api\/published-posts\.json"/)?.[1];
  assert.ok(command, "The packaged article allowlist must be checked in CI.");
  const validate = (slugs) => runInNewContext(command, {
    require: (name) => {
      assert.equal(name, "node:fs");
      return { readFileSync: () => JSON.stringify(slugs) };
    },
    process: {
      argv: ["node", "published-posts.json"],
      exit: (code) => { throw new Error(`CI rejected the article allowlist: ${code}`); },
    },
  });
  validate([]);
  validate(["published-article"]);
  for (const slugs of [null, {}, "not-an-array", ["unpublished-example"]]) {
    assert.throws(() => validate(slugs), /CI rejected the article allowlist: 1/);
  }
});
