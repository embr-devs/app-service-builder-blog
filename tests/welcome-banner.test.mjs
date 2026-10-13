import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("shared layout places the team townhall welcome immediately below navigation", async () => {
  const layout = await readFile(new URL("../src/layouts/SiteLayout.astro", import.meta.url), "utf8");
  assert.match(layout, /<Header \/>\s*<aside class="welcome-banner" aria-label="Team townhall welcome">/);
  assert.match(layout, /<p class="page-shell">Welcome to the PaaS Serverless PM Team Townhall!<\/p>/);
});
