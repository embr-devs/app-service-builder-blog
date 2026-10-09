import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const layout = await readFile(new URL("../src/layouts/SiteLayout.astro", import.meta.url), "utf8");
const bootstrap = layout.match(/<script is:inline data-theme-init>([\s\S]*?)<\/script>/)[1];

function initialize(saved, systemDark, blocked = false) {
  const dataset = {};
  const warnings = [];
  runInNewContext(bootstrap, {
    document: { documentElement: { dataset } },
    window: {
      localStorage: {
        getItem(key) {
          assert.equal(key, "builder-blog-theme");
          if (blocked) throw new Error("Storage is blocked in this fixture.");
          return saved;
        },
      },
      matchMedia(query) {
        assert.equal(query, "(prefers-color-scheme: dark)");
        return { matches: systemDark };
      },
    },
    console: { warn: (...args) => warnings.push(args) },
  });
  return { dataset, warnings };
}

test("theme initializes before the body, following the system until an explicit choice exists", () => {
  assert.ok(layout.indexOf("data-theme-init") < layout.indexOf("<body>"));
  for (const [saved, systemDark, theme, preference] of [
    [null, false, "light", "system"], [null, true, "dark", "system"],
    ["light", true, "light", "light"], ["dark", false, "dark", "dark"],
  ]) {
    const result = initialize(saved, systemDark);
    assert.deepEqual(result.dataset, { theme, themePreference: preference });
    assert.equal(result.warnings.length, 0);
  }
});

test("invalid or blocked theme storage is reported and reading still follows the system", () => {
  for (const result of [initialize("invalid", true), initialize(null, true, true)]) {
    assert.deepEqual(result.dataset, { theme: "dark", themePreference: "system" });
    assert.equal(result.warnings.length, 1);
  }
});

test("the article sidebar sticks as one bounded group rather than overlapping its note", async () => {
  const css = await readFile(new URL("../src/styles/global.css", import.meta.url), "utf8");
  const sidebar = css.match(/\.article-sidebar \{([^}]+)\}/)[1];
  assert.match(sidebar, /position: sticky/);
  assert.match(sidebar, /align-self: start/);
  assert.match(sidebar, /overflow-y: auto/);
  assert.ok(!/\.article-sidebar nav \{[^}]*position: sticky/.test(css));
});
