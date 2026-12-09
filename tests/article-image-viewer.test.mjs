import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const source = await readFile(new URL("../src/scripts/article-image-viewer.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;

function element(properties = {}) {
  const listeners = {};
  return {
    style: {}, attributes: {}, hidden: false, focused: false, scroll: [0, 0],
    addEventListener(name, listener) { listeners[name] = listener; },
    fire(name, event = {}) { listeners[name]?.(event); },
    setAttribute(name, value) { this.attributes[name] = value; },
    removeAttribute(name) { delete this.attributes[name]; },
    focus() { this.focused = true; },
    scrollTo(x, y) { this.scroll = [x, y]; },
    ...properties,
  };
}

function setup({ supported = true } = {}) {
  const controls = Object.fromEntries([
    "viewer-image", "image-stage", "image-caption", "image-error",
    "zoom-in", "zoom-out", "zoom-reset", "zoom-level", "image-close",
  ].map(name => [`[data-${name}]`, element()]));
  const image = controls["[data-viewer-image]"];
  Object.assign(image, { naturalWidth: 1600, naturalHeight: 900 });
  const stage = controls["[data-image-stage]"];
  Object.assign(stage, { clientWidth: 832, clientHeight: 632 });
  const dialog = element({
    open: false,
    querySelector: selector => controls[selector],
    showModal: supported ? function () { this.open = true; } : undefined,
    close() { this.open = false; this.fire("close"); },
  });
  const figure = { querySelector: () => ({ textContent: "Diagram caption" }) };
  const cover = element({ alt: "Architecture", src: "/fallback.svg", currentSrc: "/blog/_astro/cover.svg", closest: selector => selector === "figure" ? figure : null });
  const body = element({ alt: "Screenshot", src: "/blog/_astro/screenshot.webp", currentSrc: "", closest: () => null });
  const linked = element({ closest: () => ({}) });
  const window = element();
  runInNewContext(compiled, {
    document: { querySelector: () => dialog, querySelectorAll: () => [cover, body, linked] },
    window,
  });
  return { dialog, image, stage, cover, body, linked, window, control: name => controls[`[data-${name}]`] };
}

test("cover and body images open accessibly, preserving resolved URLs, descriptions, and linked images", () => {
  const { cover, body, linked, dialog, image, control } = setup();
  assert.equal(cover.attributes.role, "button");
  assert.equal(cover.attributes.tabindex, "0");
  assert.equal(cover.attributes["aria-haspopup"], "dialog");
  assert.match(cover.attributes["aria-label"], /Architecture/);
  assert.deepEqual(linked.attributes, {});
  cover.fire("click");
  assert.equal(dialog.open, true);
  assert.equal(image.src, "/blog/_astro/cover.svg");
  assert.equal(image.alt, "Architecture");
  assert.equal(control("image-caption").textContent, "Diagram caption");
  assert.equal(image.hidden, true);
  image.fire("load");
  assert.equal(image.hidden, false);
  assert.equal(image.style.width, "800px");
  dialog.close();
  assert.equal(cover.focused, true);
  for (const key of ["Enter", " "]) {
    let prevented = false;
    body.fire("keydown", { key, preventDefault() { prevented = true; } });
    assert.equal(prevented, true);
    assert.equal(dialog.open, true);
    assert.equal(image.src, "/blog/_astro/screenshot.webp");
    assert.equal(control("image-caption").textContent, "Screenshot");
    dialog.close();
  }
});

test("zoom is bounded, reset fits the image, and resizing refits without losing zoom", () => {
  const { cover, image, control, stage, window } = setup();
  cover.fire("click");
  assert.equal(control("zoom-out").disabled, true);
  control("zoom-in").fire("click");
  assert.equal(image.style.width, "1200px");
  assert.equal(control("zoom-level").textContent, "150%");
  stage.clientWidth = 432;
  window.fire("resize");
  assert.equal(image.style.width, "600px");
  for (let i = 0; i < 10; i++) control("zoom-in").fire("click");
  assert.equal(control("zoom-in").disabled, true);
  assert.equal(control("zoom-level").textContent, "400%");
  control("zoom-out").fire("click");
  assert.equal(control("zoom-level").textContent, "350%");
  control("zoom-reset").fire("click");
  assert.equal(image.style.width, "400px");
  assert.equal(control("zoom-level").textContent, "100%");
  assert.deepEqual(stage.scroll, [0, 0]);
});

test("closing restores focus, errors are visible, and a new image resets viewer state", () => {
  const { cover, body, dialog, image, control } = setup();
  cover.fire("click");
  image.fire("error");
  assert.equal(control("image-error").hidden, false);
  control("zoom-in").fire("click");
  dialog.fire("click", { target: image });
  assert.equal(dialog.open, true);
  dialog.fire("click", { target: dialog });
  assert.equal(dialog.open, false);
  assert.equal(cover.focused, true);
  body.fire("click");
  assert.equal(control("image-error").hidden, true);
  assert.equal(control("zoom-level").textContent, "100%");
  control("image-close").fire("click");
  assert.equal(dialog.open, false);
  assert.equal(body.focused, true);
});

test("browsers without modal dialog support keep ordinary images unchanged", () => {
  const { cover, body } = setup({ supported: false });
  assert.deepEqual(cover.attributes, {});
  assert.deepEqual(body.attributes, {});
});
