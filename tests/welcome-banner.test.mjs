import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("shared layout shows the dated MVP welcome immediately below navigation", async () => {
  const layout = await readFile(new URL("../src/layouts/SiteLayout.astro", import.meta.url), "utf8");
  assert.match(layout, /<Header \/>\s*<aside class="welcome-banner" aria-label="MVP welcome">/);
  assert.match(layout, /<time datetime="2026-10-12">October 12, 2026<\/time>/);
  assert.match(layout, /<p>Welcome MVPs to the App Service Builder PGI!<\/p>/);
});
