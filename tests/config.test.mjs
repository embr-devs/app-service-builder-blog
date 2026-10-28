import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { resources, productLink, footerLinks } from "../src/config/site.ts";

test("footer uses the approved public GitHub, Microsoft privacy and terms destinations", () => {
  assert.equal(footerLinks.find((link) => link.id === "github").href, "https://github.com/microsoft/azure-app-service-builder");
  assert.equal(footerLinks.find((link) => link.id === "privacy").href, "https://privacy.microsoft.com/privacystatement");
  assert.equal(footerLinks.find((link) => link.id === "terms").href, "https://www.microsoft.com/en-us/legal/terms-of-use");
  assert.ok(footerLinks.every((link) => link.status === "ready"));
});

test("platform calls to action use the confirmed Builder URL", () => {
  assert.equal(productLink.status, "ready");
  assert.equal(productLink.href, "https://builder.appservice.azure.com");
  assert.equal(productLink.label, "Open Builder");
});

test("Resources links to approved documentation without duplicate Roadmap or Community", () => {
  assert.deepEqual(resources.map((entry) => entry.id), ["documentation", "samples", "release-notes"]);
  assert.equal(resources[0].status, "ready");
  assert.equal(resources[0].href, "https://builder.appservice.azure.com/docs/");
  assert.equal(resources[1].status, "ready");
  assert.equal(resources[1].href, "https://builder.appservice.azure.com/docs/samples/");
  assert.equal(resources[2].label, "Release notes");
  assert.equal(resources[2].status, "ready");
  assert.equal(resources[2].href, "/release-notes.html");
});

const cwd = fileURLToPath(new URL("../", import.meta.url));
const loadConfig = (site) => {
  const env = { ...process.env };
  delete env.SITE_URL;
  if (site !== undefined) env.SITE_URL = site;
  return spawnSync(process.execPath, [
    "--input-type=module", "-e",
    'const { default: config } = await import("./astro.config.mjs"); console.log(JSON.stringify({ site: config.site }));',
  ], { cwd, env, encoding: "utf8" });
};

test("site metadata does not fabricate a production origin and normalizes a confirmed origin", () => {
  const local = loadConfig(undefined);
  assert.equal(local.status, 0, local.stderr);
  assert.deepEqual(JSON.parse(local.stdout), {});
  const configured = loadConfig("https://blog.example.test/");
  assert.equal(configured.status, 0, configured.stderr);
  assert.deepEqual(JSON.parse(configured.stdout), { site: "https://blog.example.test" });
});

test("site metadata rejects paths, credentials, queries, fragments, and non-HTTP origins", () => {
  for (const value of [
    "https://blog.example.test/path", "https://user:example@blog.example.test",
    "https://blog.example.test?q=1", "https://blog.example.test#fragment",
    "file:///tmp/example", "not a URL",
  ]) {
    const result = loadConfig(value);
    assert.notEqual(result.status, 0, `Invalid SITE_URL accepted: ${value}`);
    assert.match(result.stderr, /SITE_URL|Invalid URL/);
  }
});
