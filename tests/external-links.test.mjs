import assert from "node:assert/strict";
import { test } from "node:test";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import { compile } from "@mdx-js/mdx";
import { isExternalLink } from "../src/lib/external-links.mjs";
import rehypeBasePath from "../scripts/rehype-base-path.mjs";
import rehypeExternalLinks from "../scripts/rehype-external-links.mjs";

const site = "https://builder.appservice.azure.com";

test("off-blog web destinations include same-host portal pages but not internal or non-web links", () => {
  for (const base of ["/", "/blog/"]) {
    const options = { site, base };
    for (const href of ["https://learn.microsoft.com/", "http://example.com/", "//github.com/microsoft"]) {
      assert.equal(isExternalLink(href, options), true, href);
    }
    for (const href of [`${base}posts/example.html`, `${site}${base}posts/example.html`,
      `//builder.appservice.azure.com${base}posts/example.html`, "#heading", "?q=test",
      "../other.html", "./media/diagram.svg", "mailto:hello@example.com", "tel:+15555555555"]) {
      assert.equal(isExternalLink(href, options), false, href);
    }
    for (const path of ["/", "/docs/", "/blogger/"]) {
      assert.equal(isExternalLink(`${site}${path}`, options), base !== "/", path);
    }
  }
  assert.equal(isExternalLink(`${site}/blog`, { site, base: "/blog/" }), false);
  assert.equal(isExternalLink("https://example.com/"), true);
  assert.equal(isExternalLink("/posts/example.html"), false);
});

test("Markdown rendering protects external links and leaves local navigation and images alone", async () => {
  const processor = await createMarkdownProcessor({
    rehypePlugins: [[rehypeBasePath, { base: "/blog/" }], [rehypeExternalLinks, { site, base: "/blog/" }]],
  });
  const { code } = await processor.render(`[Learn](https://learn.microsoft.com/)

[Docs](https://builder.appservice.azure.com/docs/)

[Article](/posts/example.html)

[Heading](#heading)

[Email](mailto:hello@example.com)

![Diagram](https://example.com/diagram.svg)`, {
    fileURL: new URL("../src/content/posts/2026/11/test/index.md", import.meta.url),
  });
  assert.match(code, /href="https:\/\/learn.microsoft.com\/" target="_blank" rel="noopener noreferrer">Learn<span class="sr-only"> \(opens in a new tab\)<\/span><\/a>/);
  assert.match(code, /href="https:\/\/builder.appservice.azure.com\/docs\/" target="_blank"/);
  for (const href of ["/blog/posts/example.html", "#heading", "mailto:hello@example.com"]) {
    assert.ok(code.includes(`href="${href}">`), code);
  }
  assert.equal((code.match(/target="_blank"/g) ?? []).length, 2);
  assert.match(code, /<img src="https:\/\/example.com\/diagram.svg"/);
});

test("MDX literal anchors preserve existing rel tokens and titles while opening safely", async () => {
  const result = String(await compile({ value: `<a href="https://example.com/" target="_self" rel="nofollow" title="Reference">Reference</a>

<a href="/blog/posts/example.html">Internal</a>`, path: "/repo/src/content/posts/2026/11/test/index.mdx" }, {
    rehypePlugins: [[rehypeExternalLinks, { site, base: "/blog/" }]],
  }));
  assert.match(result, /target: "_blank"/);
  assert.match(result, /rel: "nofollow noopener noreferrer"/);
  assert.match(result, /title: "Reference"/);
  assert.match(result, /opens in a new tab/);
  assert.equal((result.match(/target:/g) ?? []).length, 1);
});

test("literal HTML anchors in Markdown use the same policy", async () => {
  const processor = await createMarkdownProcessor({
    rehypePlugins: [[rehypeExternalLinks, { site, base: "/blog/" }]],
  });
  const { code } = await processor.render('<a href="https://example.com/" rel="nofollow">Reference</a>', {
    fileURL: new URL("../src/content/posts/2026/11/test/index.md", import.meta.url),
  });
  assert.match(code, /target="_blank"/);
  assert.match(code, /rel="nofollow noopener noreferrer"/);
  assert.match(code, /opens in a new tab/);
});

test("release-note Markdown links stay unchanged unless explicitly marked", async () => {
  const processor = await createMarkdownProcessor({
    rehypePlugins: [[rehypeExternalLinks, { site, base: "/blog/" }]],
  });
  const { code } = await processor.render(`[Docs](https://builder.appservice.azure.com/docs/)

<a href="https://builder.appservice.azure.com/docs/" target="_blank" rel="noopener noreferrer">Explicit docs link<span class="sr-only"> (opens in a new tab)</span></a>`, {
    fileURL: new URL("../src/content/release-notes/example.md", import.meta.url),
  });
  assert.match(code, /href="https:\/\/builder.appservice.azure.com\/docs\/">Docs<\/a>/);
  assert.match(code, /target="_blank" rel="noopener noreferrer">Explicit docs link/);
  assert.equal((code.match(/target="_blank"/g) ?? []).length, 1);
});
