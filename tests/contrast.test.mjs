import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { codeTheme, codeDarkTheme } from "../src/styles/code-theme.mjs";

const luminance = (hex) => {
  const channels = hex.slice(1).match(/../g).map((value) => {
    const channel = parseInt(value, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return channels.reduce((total, value, index) => total + value * [0.2126, 0.7152, 0.0722][index], 0);
};

for (const theme of [codeTheme, codeDarkTheme]) test(`${theme.name} syntax foregrounds meet normal-text contrast`, () => {
  const background = luminance(theme.colors["editor.background"]);
  const foregrounds = [
    theme.colors["editor.foreground"],
    ...theme.tokenColors.map((token) => token.settings.foreground),
  ];
  for (const color of foregrounds) {
    const foreground = luminance(color);
    const contrast = (Math.max(background, foreground) + 0.05) / (Math.min(background, foreground) + 0.05);
    assert.ok(contrast >= 4.5, `${color} has contrast ${contrast.toFixed(2)}; required: 4.5`);
  }
});

test("both reading palettes meet text contrast, code surfaces match, and no-JS dark colors stay in sync", async () => {
  const css = await readFile(new URL("../src/styles/global.css", import.meta.url), "utf8");
  const light = css.match(/:root \{([^}]+)\}/)[1];
  const dark = css.match(/:root\[data-theme="dark"\] \{([^}]+)\}/)[1];
  const automatic = css.match(/:root:not\(\[data-theme\]\) \{([^}]+)\}/)[1];
  assert.equal(dark.replace(/\s/g, ""), automatic.replace(/\s/g, ""));
  const pairs = [
    ["ink", "paper"], ["ink", "surface"], ["muted", "paper"],
    ["muted", "surface"], ["muted", "code"], ["violet", "paper"],
    ["violet", "surface"], ["violet", "violet-soft"],
    ["violet-hover", "violet-soft"], ["note-ink", "note"],
    ["surface", "ink"], ["surface", "violet-hover"],
  ];
  for (const [source, theme] of [[light, codeTheme], [dark, codeDarkTheme]]) {
    const colors = Object.fromEntries([...source.matchAll(/--([\w-]+):\s*(#[\da-f]{6});/gi)].map((match) => [match[1], match[2]]));
    assert.equal(colors.surface, theme.colors["editor.background"]);
    for (const [foreground, background] of pairs) {
      const a = luminance(colors[foreground]);
      const b = luminance(colors[background]);
      const contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      assert.ok(contrast >= 4.5, `${theme.name} ${foreground}/${background}: ${contrast.toFixed(2)} < 4.5`);
    }
  }
});
