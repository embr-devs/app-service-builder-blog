import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { compile } from "@mdx-js/mdx";
import { normalizeBasePath, withBasePath, withoutBasePath } from "../src/lib/base-path.mjs";
import rehypeBasePath from "../scripts/rehype-base-path.mjs";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";

test("base paths default to root and normalize complete lowercase segments only", () => {
  assert.equal(normalizeBasePath(), "/");
  for (const path of ["/", "/blog", "/blog/", "/builder-blog/notes", "/builder-blog/notes/"]) {
    assert.equal(normalizeBasePath(path), path.endsWith("/") ? path : `${path}/`);
  }
  for (const path of ["", "blog", "//", "/blog//", "/blog//notes", "/Blog", "/blog_1",
    "/../blog", "/blog/.", "/blog?draft", "/blog#top", "/%62log", "/blog\\notes",
    "https://example.com/blog/", "/-blog", "/blog-", null, false]) {
    assert.throws(() => normalizeBasePath(path), /BLOG_BASE_PATH/);
  }
});

test("public paths preserve queries/fragments and stripping requires a segment boundary", () => {
  for (const base of ["/", "/blog/", "/builder/blog/"]) {
    for (const path of ["/", "/posts/a-small-manifest.html", "/roadmap.html?item=test#feature-test", "/api/feature-votes?ids=4"]) {
      const publicPath = withBasePath(path, base);
      assert.equal(withoutBasePath(publicPath, base), path);
    }
  }
  assert.equal(withoutBasePath("/blog", "/blog/"), "/");
  assert.equal(withoutBasePath("/blog/", "/blog/"), "/");
  for (const path of ["/blogger/post.html", "/posts.html", "//other.test/blog/"]) {
    assert.equal(withoutBasePath(path, "/blog/"), undefined);
  }
  for (const path of ["https://other.test/", "//other.test/", "posts.html", undefined]) {
    assert.throws(() => withBasePath(path, "/blog/"), /single slash/);
  }
});

test("Markdown and literal MDX URLs get the base without rewriting external, relative, or fragment URLs", () => {
  const tree = { type: "root", children: [
    { type: "element", properties: { href: "/posts.html?q=build#results", src: "/assets/image.svg", poster: "/assets/poster.png" } },
    ...["https://learn.microsoft.com/", "//cdn.example/image.png", "#heading", "local.png"].map(src => ({
      type: "element", properties: { src },
    })),
    { type: "mdxJsxFlowElement", attributes: [
      { type: "mdxJsxAttribute", name: "href", value: "/roadmap.html" },
      { type: "mdxJsxAttribute", name: "src", value: { type: "mdxJsxAttributeValueExpression", value: "image" } },
    ] },
  ] };
  const root = structuredClone(tree);
  rehypeBasePath({ base: "/" })(root);
  assert.deepEqual(root, tree);
  rehypeBasePath({ base: "/blog/" })(tree);
  assert.deepEqual(tree.children[0].properties, {
    href: "/blog/posts.html?q=build#results", src: "/blog/assets/image.svg", poster: "/blog/assets/poster.png",
  });
  assert.deepEqual(tree.children.slice(1, 5).map(node => node.properties.src),
    ["https://learn.microsoft.com/", "//cdn.example/image.png", "#heading", "local.png"]);
  assert.equal(tree.children[5].attributes[0].value, "/blog/roadmap.html");
  assert.equal(tree.children[5].attributes[1].value.value, "image");
});

test("public article/topic/roadmap URLs change without changing discussion identity", async () => {
  for (const base of ["/", "/blog/"]) {
    const require = () => ({ sitePath: path => withBasePath(path, base) });
    const article = {};
    const roadmap = {};
    for (const [file, exports] of [["format.ts", article], ["roadmap.ts", roadmap]]) {
      const source = await readFile(new URL(`../src/lib/${file}`, import.meta.url), "utf8");
      const compiled = ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 });
      runInNewContext(compiled, { exports, require });
    }
    assert.equal(article.postUrl("a-small-manifest"), `${base}posts/a-small-manifest.html`);
    assert.equal(article.topicUrl("tutorials"), `${base}topics/tutorials.html`);
    assert.equal(article.postDiscussionKey("a-small-manifest"), "/posts/a-small-manifest.html");
    assert.equal(roadmap.roadmapUrl("faster-builds"), `${base}roadmap.html?item=faster-builds#feature-faster-builds`);
    assert.equal(roadmap.roadmapDiscussionKey("faster-builds"), "/roadmap/faster-builds.html");
  }
});

test("the MDX compiler applies rewriting to real Markdown and JSX nodes", async () => {
  const result = await compile('[Articles](/posts.html)\n\n![Cover](/assets/cover.svg)\n\n<a href="/roadmap.html">Roadmap</a>', {
    rehypePlugins: [[rehypeBasePath, { base: "/blog/" }]],
  });
  for (const path of ["/blog/posts.html", "/blog/assets/cover.svg", "/blog/roadmap.html"]) {
    assert.ok(String(result).includes(path), `Missing compiled URL ${path}`);
  }
});

test("Markdown preserves an accessible external video and fallback while prefixing local links", async () => {
  const processor = await createMarkdownProcessor({
    rehypePlugins: [[rehypeBasePath, { base: "/blog/" }]],
  });
  const { code } = await processor.render(`<div class="video-embed">
<iframe src="https://www.youtube-nocookie.com/embed/2yJvKFF3ems?start=6" title="Builder conversation" width="560" height="315" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
</div>

[Watch on YouTube](https://www.youtube.com/watch?v=2yJvKFF3ems&t=6s)

[Roadmap](/roadmap.html)`);
  assert.match(code, /src="https:\/\/www\.youtube-nocookie\.com\/embed\/2yJvKFF3ems\?start=6"/);
  assert.match(code, /title="Builder conversation"/);
  assert.match(code, /allowfullscreen/);
  assert.match(code, /href="https:\/\/www\.youtube\.com\/watch\?v=2yJvKFF3ems&#x26;t=6s">Watch on YouTube<\/a>/);
  assert.match(code, /href="\/blog\/roadmap\.html"/);
});

test("search only accepts result URLs inside the configured base with strict article/roadmap shapes", async () => {
  const source = await readFile(new URL("../src/scripts/search-dialog.ts", import.meta.url), "utf8");
  const compiled = ts.transpile(`${source}\nexport { isEntry };`, {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
  });
  for (const base of ["/", "/blog/"]) {
    const exports = {};
    runInNewContext(compiled, { exports, document: { querySelector: () => null }, require: () => ({
      sitePath: path => withBasePath(path, base), siteRelativePath: path => withoutBasePath(path, base),
    }) });
    const entry = { title: "Test", summary: "Summary", tags: ["engineering"], kind: "Article" };
    assert.equal(exports.isEntry({ ...entry, url: `${base}posts/article.html` }), true);
    assert.equal(exports.isEntry({ ...entry, kind: "Roadmap", url: `${base}roadmap.html?item=test#feature-test` }), true);
    for (const path of ["https://evil.example/posts/article.html", "//evil.example/posts/article.html",
      `${base}../posts/article.html`, `${base}posts/article.html?redirect=evil`, `${base}posts/article.html#fragment`,
      `${base}roadmap.html?item=test#feature-other`, `${base}posts/%61rticle.html`, "/blogger/posts/article.html"]) {
      assert.equal(exports.isEntry({ ...entry, url: path }), false, path);
    }
    if (base !== "/") assert.equal(exports.isEntry({ ...entry, url: "/posts/article.html" }), false);
  }
});
