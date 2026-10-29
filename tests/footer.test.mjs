import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("footer shows Microsoft copyright with the build year without the removed demo label", async () => {
  const footer = await readFile(new URL("../src/components/Footer.astro", import.meta.url), "utf8");
  assert.match(footer, /const copyrightYear = new Date\(\)\.getUTCFullYear\(\)/);
  assert.match(footer, /<p>&copy; \{copyrightYear\} Microsoft<\/p>/);
  assert.doesNotMatch(footer, /Original demo content/);
  assert.match(footer, /src=\{sitePath\("\/assets\/brand\/microsoft\.png"\)\} alt="Microsoft" width="108" height="23"/);
  const logo = await readFile(new URL("../public/assets/brand/microsoft.png", import.meta.url));
  assert.equal(logo.subarray(1, 4).toString(), "PNG");
  assert.ok(!footer.includes("Local preview"));
});

test("the footer keeps one separator without a trailing line on the last homepage row", async () => {
  const global = await readFile(new URL("../src/styles/global.css", import.meta.url), "utf8");
  const home = await readFile(new URL("../src/styles/home.css", import.meta.url), "utf8");
  const footerMain = global.match(/\.footer-main \{([^}]*)\}/);
  assert.ok(footerMain);
  assert.match(footerMain[1], /border-top: 1px solid var\(--line-strong\)/);
  assert.doesNotMatch(footerMain[1], /border-bottom/);
  assert.match(home, /\.home-journal \.journal-list \.post-card:last-child \{ border-bottom: 0;/);
});
