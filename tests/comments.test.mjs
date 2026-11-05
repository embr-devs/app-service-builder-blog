import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { comments } from "../src/config/comments.ts";

const source = await readFile(new URL("../src/scripts/comments.ts", import.meta.url), "utf8");
const script = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText;

class Element {
  dataset = {};
  hidden = true;
  disabled = false;
  textContent = "";
  listeners = new Map();
  addEventListener(name, callback) {
    const listeners = this.listeners.get(name) ?? [];
    this.listeners.set(name, [...listeners, callback]);
  }
  emit(name, event = {}) {
    for (const callback of this.listeners.get(name) ?? []) callback(event);
  }
  remove() { this.removed = true; }
  removeEventListener(name, callback) {
    this.listeners.set(name, (this.listeners.get(name) ?? []).filter(listener => listener !== callback));
  }
}

function initialize(href = "https://blog.example/posts/a-small-manifest.html") {
  const section = new Element();
  section.dataset = {
    repo: comments.repository, repoId: comments.repositoryId,
    category: comments.category, categoryId: comments.categoryId,
    term: "/posts/a-small-manifest.html",
  };
  const button = new Element();
  const status = new Element();
  const container = new Element();
  const root = { dataset: { theme: "light" } };
  const scripts = [];
  const messages = [];
  const warnings = [];
  const timers = new Map();
  const observers = [];
  const exports = {};
  let disconnected = 0;
  let frame;
  let timerId = 0;
  const window = new Element();
  window.location = { href };
  window.setTimeout = (callback) => { timers.set(++timerId, callback); return timerId; };
  window.clearTimeout = (id) => timers.delete(id);
  section.querySelector = (selector) => ({
    "[data-load-comments]": button, "[data-comments-status]": status, ".giscus": container,
  })[selector];
  section.append = (element) => scripts.push(element);
  container.replaceChildren = () => { frame = undefined; };
  container.querySelector = () => frame;
  runInNewContext(script, {
    URL, window, exports,
    document: {
      documentElement: root,
      querySelector: () => section,
      createElement: (name) => { assert.equal(name, "script"); return new Element(); },
    },
    MutationObserver: class {
      constructor(callback) { observers.push(callback); }
      observe(target, options) {
        assert.equal(target, root);
        assert.equal(options.attributeFilter[0], "data-theme");
      }
      disconnect() { disconnected++; }
    },
    console: { warn: (...args) => warnings.push(args) },
  });
  const loadFrame = () => {
    frame = new Element();
    frame.contentWindow = { postMessage: (message, origin) => messages.push({ message, origin }) };
    scripts.at(-1).emit("load");
    container.emit("load", { target: frame });
    return frame;
  };
  return { button, status, root, scripts, messages, warnings, timers, observers, window, loadFrame, remount: () => exports.mountComments(section), disconnected: () => disconnected };
}

test("dynamic feature comments clean up timers, observers, listeners and iframe on close", () => {
  const fixture = initialize();
  const dispose = fixture.remount();
  const frame = fixture.loadFrame();
  const lastScript = fixture.scripts.at(-1);
  dispose();
  assert.equal(fixture.disconnected(), 1);
  assert.equal(lastScript.removed, true);
  assert.equal(fixture.timers.size, 0);
  const warnings = fixture.warnings.length;
  lastScript.emit("error");
  fixture.window.emit("message", { origin: "https://giscus.app", source: frame.contentWindow, data: { giscus: { error: "late error" } } });
  assert.equal(fixture.warnings.length, warnings);
});
test("published articles use the public comments repo; drafts never render the widget", async () => {
  assert.equal(comments.repository, "embr-devs/app-service-builder-blog-comments");
  assert.match(comments.repositoryId, /^R_/);
  assert.match(comments.categoryId, /^DIC_/);
  const article = await readFile(new URL("../src/pages/posts/[slug].astro", import.meta.url), "utf8");
  assert.match(article, /const published = isPostPublished\(post\.data\)/);
  assert.match(article, /published && <ArticleComments postPath=\{postDiscussionKey\(post\.slug\)\}/);
  const component = await readFile(new URL("../src/components/ArticleComments.astro", import.meta.url), "utf8");
  assert.match(component, /View discussions on GitHub/);
  assert.match(component, /Anyone can read the comments/);
  assert.match(component, /Sign in with GitHub to comment or react/);
  assert.ok(!component.includes('src="https://giscus.app'));
});

test("comments load automatically without sign-in or a button; thread keys exclude the hostname", () => {
  const fixture = initialize();
  assert.equal(fixture.scripts.length, 1);
  assert.equal(fixture.button.hidden, true);
  assert.equal(fixture.status.hidden, false);
  assert.match(fixture.status.textContent, /Loading/);
  const script = fixture.scripts[0];
  assert.equal(script.src, "https://giscus.app/client.js");
  assert.equal(script.crossOrigin, "anonymous");
  assert.equal(script.dataset.repo, comments.repository);
  assert.equal(script.dataset.repoId, comments.repositoryId);
  assert.equal(script.dataset.categoryId, comments.categoryId);
  assert.equal(script.dataset.mapping, "specific");
  assert.equal(script.dataset.term, "/posts/a-small-manifest.html");
  assert.equal(script.dataset.strict, "1");
  assert.equal(script.dataset.reactionsEnabled, "1");
  assert.equal(script.dataset.theme, "light");
  assert.equal(fixture.button.disabled, true);
  fixture.loadFrame();
  assert.equal(fixture.button.hidden, true);
  assert.equal(fixture.status.hidden, true);
  assert.equal(fixture.timers.size, 0);
});

test("comments follow the latest theme, including changes while the iframe is loading", () => {
  const fixture = initialize();
  fixture.root.dataset.theme = "dark";
  assert.equal(fixture.scripts[0].dataset.theme, "light");
  fixture.loadFrame();
  assert.equal(fixture.messages.at(-1).message.giscus.setConfig.theme, "dark_dimmed");
  fixture.root.dataset.theme = "light";
  fixture.loadFrame();
  assert.equal(fixture.messages.at(-1).message.giscus.setConfig.theme, "light");
  fixture.root.dataset.theme = "dark";
  fixture.observers[0]();
  assert.equal(fixture.messages.at(-1).message.giscus.setConfig.theme, "dark_dimmed");
  assert.equal(fixture.messages.at(-1).origin, "https://giscus.app");
});

test("script errors, blocked execution, and timeouts surface recovery rather than claiming success", () => {
  for (const failure of ["error", "load", "timeout"]) {
    const fixture = initialize();
    if (failure === "timeout") [...fixture.timers.values()][0]();
    else fixture.scripts[0].emit(failure);
    assert.equal(fixture.status.hidden, false);
    assert.match(fixture.status.textContent, /unavailable/);
    assert.equal(fixture.button.disabled, false);
    assert.equal(fixture.button.textContent, "Retry comments");
    assert.equal(fixture.warnings.length, 1);
    assert.equal(fixture.button.hidden, false);
    fixture.button.emit("click");
    assert.equal(fixture.scripts[0].removed, true);
    assert.equal(fixture.scripts.length, 2);
    assert.equal(fixture.button.hidden, true);
  }
});

test("only the Giscus iframe can report errors, and a new article's empty thread is normal", () => {
  const fixture = initialize();
  const frame = fixture.loadFrame();
  const error = { giscus: { error: "Repository unavailable" } };
  fixture.window.emit("message", { origin: "https://untrusted.example", source: frame.contentWindow, data: error });
  fixture.window.emit("message", { origin: "https://giscus.app", source: {}, data: error });
  fixture.window.emit("message", {
    origin: "https://giscus.app", source: frame.contentWindow,
    data: { giscus: { error: "Discussion not found" } },
  });
  assert.equal(fixture.warnings.length, 0);
  fixture.window.emit("message", { origin: "https://giscus.app", source: frame.contentWindow, data: error });
  assert.equal(fixture.warnings.length, 1);
  assert.equal(fixture.status.hidden, false);
  assert.equal(fixture.button.hidden, false);
});

test("a reader-initiated GitHub callback resumes Giscus authorization", () => {
  const fixture = initialize("https://blog.example/posts/a-small-manifest.html?giscus=synthetic-test-session");
  assert.equal(fixture.scripts.length, 1);
  assert.equal(fixture.scripts[0].src, "https://giscus.app/client.js");
});
