import assert from "node:assert/strict";
import { test } from "node:test";
import { codeTheme } from "../src/styles/code-theme.mjs";

const luminance = (hex) => {
  const channels = hex.slice(1).match(/../g).map((value) => {
    const channel = parseInt(value, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return channels.reduce((total, value, index) => total + value * [0.2126, 0.7152, 0.0722][index], 0);
};

test("every syntax theme foreground meets normal-text contrast against the actual code surface", () => {
  const background = luminance(codeTheme.colors["editor.background"]);
  const foregrounds = [
    codeTheme.colors["editor.foreground"],
    ...codeTheme.tokenColors.map((token) => token.settings.foreground),
  ];
  for (const color of foregrounds) {
    const foreground = luminance(color);
    const contrast = (Math.max(background, foreground) + 0.05) / (Math.min(background, foreground) + 0.05);
    assert.ok(contrast >= 4.5, `${color} has contrast ${contrast.toFixed(2)}; required: 4.5`);
  }
});
