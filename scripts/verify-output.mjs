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
