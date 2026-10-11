import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("homepage identifies Builder before the stories with a reading-first action", async () => {
  const page = await readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8");
  assert.match(page, /<h1 id="page-heading">App Service<br \/><span>Builder<\/span><\/h1>/);
  assert.match(page, /class="masthead-logo" src="\/assets\/brand\/app-service-builder\.svg" alt=""/);
  assert.ok(!page.includes("Explore Builder docs"));
  assert.match(page, /href="\/posts\.html">Browse articles/);
  assert.match(page, /class="masthead-browse" href="\/posts\.html"/);
  assert.ok(!page.includes("Start building"));
  assert.ok(page.indexOf('class="masthead"') < page.indexOf('class="featured-story"'));
  assert.ok(!page.includes("A little insight."));
});

test("desktop, mobile and footer share the platform link registry", async () => {
  const header = await readFile(new URL("../src/components/Header.astro", import.meta.url), "utf8");
  const footer = await readFile(new URL("../src/components/Footer.astro", import.meta.url), "utf8");
  assert.match(header, /class="product-link" href=\{productLink\.href\}/);
  assert.match(header, /class="mobile-product" href=\{productLink\.href\}/);
  assert.match(footer, /class="footer-archive footer-product" href=\{productLink\.href\}/);
  assert.match(header, /\{productLink\.label\}/);
  assert.match(footer, /href=\{productLink\.href\}>Start building/);
});
