import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("shared layout shows the dated MVP welcome immediately below navigation", async () => {
  const layout = await readFile(new URL("../src/layouts/SiteLayout.astro", import.meta.url), "utf8");
  assert.match(layout, /<Header \/>\s*<aside class="welcome-banner" aria-label="MVP welcome">/);
  assert.match(layout, /<time datetime="2026-10-12">October 12, 2026<\/time>/);
  assert.match(layout, /<p>Welcome MVPs to the App Service Builder PGI!<\/p>/);
  assert.match(layout, /Use this form to <a href="https:\/\/forms\.cloud\.microsoft\/r\/VFWXysKWKy" target="_blank" rel="noopener noreferrer">sign up for the private preview/);
  assert.match(layout, /<span class="sr-only"> \(opens in a new tab\)<\/span>/);
});
