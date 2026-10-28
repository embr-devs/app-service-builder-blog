import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import { resolve, relative, sep, isAbsolute } from "node:path";

const root = resolve(process.argv[2] ?? "dist");
const walk = async (directory) => {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(path));
    else files.push(path);
  }
  return files;
};
const files = await walk(root);
assert.ok(!files.some((file) => relative(root, file).split(sep).includes(".github")),
  "Repository skills and GitHub configuration must not be published.");
const htmlFiles = files.filter((file) => file.endsWith(".html"));
assert.ok(htmlFiles.length > 0, "The output must contain generated HTML pages.");
assert.ok(files.includes(resolve(root, "index.html")), "The homepage is missing.");
assert.ok(!files.includes(resolve(root, "posts/unpublished-example.html")), "A draft article was published.");

const releaseIndex = await readFile(resolve(root, "release-notes.html"), "utf8");
const releaseSlug = "2026-10-28-zip-deployment-and-portal-updates";
const releasePath = `/release-notes/${releaseSlug}.html`;
assert.ok(releaseIndex.includes(`href="${releasePath}"`), "Release index must link to this week's release note.");
const releaseHtml = await readFile(resolve(root, `.${releasePath}`), "utf8");
for (const html of [releaseIndex, releaseHtml]) {
  assert.doesNotMatch(html, /noindex|msft\.ghe\.com|coreai\/embr|\b\d{2}\.\d{2}\.\d{4}\.\d\b|\b[a-f0-9]{40}\b/,
    "Release output must not contain demo metadata or private deployment evidence.");
  assert.match(html, /Private preview|Private Preview/, "Release output must retain actual availability.");
  assert.match(html, /href="\/release-notes\.html"/, "Resources must expose the release section.");
  assert.doesNotMatch(html, /href="\/release-notes\.html"[^>]*target="_blank"/,
    "Internal resource navigation must stay in the same tab.");
  const visibleText = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, " ");
  assert.doesNotMatch(visibleText, /\bdraft\b|awaiting approval|not published|unpublished|pull request/i,
    "Public release notes must not show editorial process banners.");
}
assert.match(releaseHtml, /development and test/);
assert.match(releaseHtml, /not an announcement of/);
assert.match(releaseHtml, /ZIP source deployment is not available through the Portal/);
assert.match(releaseHtml, /compatible Builder CLI/);
assert.match(releaseHtml, /Danger zone/);
assert.match(releaseHtml, /pending until cleanup succeeds/);
assert.doesNotMatch(releaseHtml, /scale.to.zero|HTTP autoscal|deploy-zip-source/);
for (const path of ["index.html", "posts.html", "topics.html", "search-index.json"]) {
  assert.ok(!(await readFile(resolve(root, path), "utf8")).includes(releaseSlug),
    `Release notes leaked into article discovery: ${path}`);
}

let references = 0;
for (const file of htmlFiles) {
  const html = await readFile(file, "utf8");
  assert.ok(!html.includes('class="draft-preview-notice"'), `Draft preview mode leaked into ${file}`);
  assert.ok(!html.includes("This draft must never appear"), `Draft content leaked into ${file}`);
  assert.match(html, /<h1[\s>]/, `A page is missing its main heading: ${file}`);
  for (const [, encoded] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const href = encoded.replaceAll("&amp;", "&");
    assert.notEqual(href, "#", `A dead placeholder link appeared in ${file}`);
    assert.ok(!href.startsWith("javascript:"), "Script URLs are not allowed.");
    const url = new URL(href, `http://local.test/${relative(root, file).split(sep).join("/")}`);
    if (url.origin !== "http://local.test") continue;
    const pathname = decodeURIComponent(url.pathname);
    const target = resolve(root, pathname === "/" ? "index.html" : `.${pathname}`);
    const rel = relative(root, target);
    assert.ok(!rel.startsWith(`..${sep}`) && rel !== ".." && !isAbsolute(rel), "A public URL escaped the output directory.");
    assert.ok((await stat(target)).isFile(), `Missing linked output: ${href} in ${relative(root, file)}`);
    if (url.hash && target.endsWith(".html")) {
      const targetHtml = target === file ? html : await readFile(target, "utf8");
      const anchor = decodeURIComponent(url.hash.slice(1));
      assert.ok(targetHtml.includes(`id="${anchor}"`), `Missing anchor ${href} in ${relative(root, file)}`);
    }
    references++;
  }
}
console.log(`Verified ${htmlFiles.length} HTML pages, ${references} local references, and draft exclusion in ${root}.`);
