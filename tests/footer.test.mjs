import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("footer shows Microsoft copyright with the build year and a separate demo notice", async () => {
  const footer = await readFile(new URL("../src/components/Footer.astro", import.meta.url), "utf8");
  assert.match(footer, /const copyrightYear = new Date\(\)\.getUTCFullYear\(\)/);
  assert.match(footer, /<p>&copy; \{copyrightYear\} Microsoft<\/p>/);
  assert.match(footer, /\{demo && <p>Original demo content<\/p>\}/);
  assert.match(footer, /src="\/assets\/brand\/microsoft\.png" alt="Microsoft" width="108" height="23"/);
  const logo = await readFile(new URL("../public/assets/brand/microsoft.png", import.meta.url));
  assert.equal(logo.subarray(1, 4).toString(), "PNG");
  assert.ok(!footer.includes("Local preview"));
});
