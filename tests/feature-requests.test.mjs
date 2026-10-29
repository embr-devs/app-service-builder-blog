import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("feature requests have desktop/mobile navigation and an independent public page", async () => {
  const header = await readFile(new URL("../src/components/Header.astro", import.meta.url), "utf8");
  assert.equal((header.match(/href=\{sitePath\("\/feature-requests\.html"\)\}/g) || []).length, 2);
  const page = await readFile(new URL("../src/pages/feature-requests.astro", import.meta.url), "utf8");
  assert.match(page, /featureRequests\.submitUrl/);
  assert.match(page, /class="requests-submit" href=\{featureRequests\.submitUrl\} target="_blank" rel="noopener noreferrer">Request a feature<span class="sr-only"> \(opens in a new tab\)<\/span>/);
  assert.match(page, /On GitHub · sign-in required/);
  assert.match(page, /featureRequests\.issuesUrl/);
  assert.match(page, /not delivery commitments/);
  assert.match(page, /<noscript>/);
  const css = await readFile(new URL("../src/styles/global.css", import.meta.url), "utf8");
  assert.match(css, /@media \(max-width: 900px\) \{[\s\S]*?\.desktop-nav \{ display: none; \}/);
});

test("blog votes use direct anonymous controls, not GitHub reaction actions", async () => {
  const script = await readFile(new URL("../src/scripts/feature-requests.ts", import.meta.url), "utf8");
  assert.match(script, /data-vote-direction/);
  assert.match(script, /aria-pressed/);
  assert.match(script, /fetch\(sitePath\(`\/api\/feature-votes\/\$\{number\}`\)/);
  assert.match(script, /body: JSON\.stringify\(\{ vote \}\)/);
  assert.match(script, /window\.localStorage\.setItem\(voterKey, voter\)/);
  assert.ok(!script.includes("Vote on GitHub for"));
});

test("hosted requests use the API, local development uses the public store, and text stays untrusted", async () => {
  const script = await readFile(new URL("../src/scripts/feature-requests.ts", import.meta.url), "utf8");
  assert.match(script, /import\.meta\.env\.DEV \? createFeatureRequestStore\(\) : null/);
  assert.match(script, /fetch\(sitePath\("\/api\/feature-requests"\)/);
  assert.match(script, /heading\.append\(link\(request\.title, request\.url\)\)/);
  assert.match(script, /summary\.textContent = request\.summary/);
  assert.ok(!script.includes("innerHTML"));
  const server = await readFile(new URL("../api/server.mjs", import.meta.url), "utf8");
  assert.match(server, /const featureRequestStore = createFeatureRequestStore\(\)/);
  assert.match(server, /roadmapEngagement, featureRequestStore, voteStore/);
});
