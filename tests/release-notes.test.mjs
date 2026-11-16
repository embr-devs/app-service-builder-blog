import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import ts from "typescript";
import { z } from "astro/zod";
import { validateSlug } from "../src/lib/format.ts";
import { withBasePath } from "../src/lib/base-path.mjs";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const compile = (source) => ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;

test("release-note list titles wrap naturally instead of balancing short lines", async () => {
  const css = await read("src/styles/release-notes.css");
  const heading = css.match(/\.release-notes-list h2 \{([^}]*)\}/)?.[1];
  assert.ok(heading);
  assert.match(heading, /text-wrap: wrap;/);
});

test("release metadata requires real dates, explicit availability and a valid coverage period; drafts default private", async () => {
  const exports = {};
  runInNewContext(compile(await read("src/content.config.ts")), { exports, require: (name) => {
    if (name === "astro:content") return { defineCollection: (options) => options };
    if (name === "astro/zod") return { z };
    if (name === "astro/loaders") return { glob() {}, file() {} };
    return { isAuthorId: () => true, isTopicId: () => true };
  } });
  const schema = exports.collections.releaseNotes.schema;
  const valid = { title: "Runtime maintenance", summary: "Image maintenance.", periodStart: "2026-10-26", date: "2026-10-28", availability: "Private preview" };
  assert.equal(schema.parse(valid).draft, true);
  assert.equal(schema.parse({ ...valid, draft: false }).draft, false);
  for (const override of [
    { title: " " }, { summary: "" }, { date: "2026-02-30" }, { date: "2026-10-25" },
    { periodStart: "2026-13-01" }, { date: undefined }, { availability: undefined },
    { availability: "Production" },
  ]) assert.equal(schema.safeParse({ ...valid, ...override }).success, false);
});

test("release routes reject unsafe and duplicate slugs, sort deterministically and always exclude drafts", async () => {
  let base = "/";
  let entries = [
    { id: "z-maintenance", data: { date: "2026-10-28", draft: false } },
    { id: "a-maintenance", data: { date: "2026-10-28", draft: false } },
    { id: "older", data: { date: "2026-10-26", draft: false } },
    { id: "unpublished-release", data: { date: "2026-10-29", draft: true } },
  ];
  const exports = {};
  runInNewContext(compile(await read("src/lib/release-notes.ts")), {
    exports, require: (name) => name === "astro:content"
      ? { getCollection: async (collection) => { assert.equal(collection, "releaseNotes"); return entries; } }
      : name === "./urls" ? { sitePath: path => withBasePath(path, base) } : { validateSlug },
  });
  assert.deepEqual(Array.from(await exports.getReleaseNotes(), (note) => note.id), ["a-maintenance", "z-maintenance", "older"]);
  assert.equal(exports.releaseNoteUrl("runtime-maintenance"), "/release-notes/runtime-maintenance.html");
  base = "/blog/";
  assert.equal(exports.releaseNoteUrl("runtime-maintenance"), "/blog/release-notes/runtime-maintenance.html");
  for (const slug of ["../private", "UPPER", "a/b", "bad--slug"]) {
    assert.throws(() => exports.releaseNoteUrl(slug), /Invalid route slug/);
  }
  entries.push({ ...entries[0], data: { ...entries[0].data, draft: true } });
  await assert.rejects(exports.getReleaseNotes(), /Duplicate release note route/);
  entries = [{ id: "../private", data: { draft: true } }];
  await assert.rejects(exports.getReleaseNotes(), /Invalid route slug/);
});

test("release pages stay independent of article features and explicitly disable demo metadata", async () => {
  for (const path of ["src/pages/release-notes.astro", "src/pages/release-notes/[slug].astro"]) {
    const source = await read(path);
    assert.match(source, /demo=\{false\}/);
    assert.match(source, /getReleaseNotes/);
    assert.doesNotMatch(source, /getPosts|ArticleComments|ArticleViews|AuthorByline|PostMeta/);
  }
  for (const path of ["src/pages/index.astro", "src/pages/posts.astro", "src/pages/topics.astro", "src/pages/topics/[tag].astro", "src/pages/search-index.json.ts"]) {
    assert.doesNotMatch(await read(path), /getReleaseNotes|releaseNotes/);
  }
  const menu = await read("src/components/ResourceMenu.astro");
  assert.match(menu, /resource\.href\.startsWith\("\/"\) \? sitePath\(resource\.href\) : resource\.href/);
  assert.match(await read("src/pages/release-notes/[slug].astro"), /sitePath\("\/release-notes\.html"\)/);
  assert.match(menu, /target=\{resource\.href\.startsWith\("https:\/\/"\) \? "_blank" : undefined\}/);
});

test("the release note includes verified ZIP and Portal changes while retaining preview boundaries", async () => {
  const note = await read("src/content/release-notes/2026-10-28-zip-deployment-and-portal-updates.md");
  assert.match(note, /availability: "Private preview"/);
  assert.match(note, /development and test/);
  assert.match(note, /not an announcement of new\s+language-version support/);
  assert.match(note, /does not establish/);
  assert.match(note, /without connecting a GitHub/);
  assert.match(note, /API or a compatible Builder CLI/);
  assert.match(note, /`builder\.yaml`\s+at the root of the ZIP/);
  assert.match(note, /not available through the Portal/);
  for (const phrase of ["fork the template repository inline", "environment you are using", "**Deploying**", "**Danger zone**", "access control (IAM)", "pending until cleanup succeeds"]) {
    assert.ok(note.includes(phrase), phrase);
  }
  const body = note.split("---").slice(2).join("---");
  assert.doesNotMatch(body, /\bdraft\b|awaiting approval|not published|unpublished|pull request/i);
  assert.doesNotMatch(note, /msft\.ghe\.com|coreai\/embr|\b\d{2}\.\d{2}\.\d{4}\.\d\b|\b[a-f0-9]{40}\b|CVE-|scale.to.zero|HTTP autoscal|deploy-zip-source/);
});
