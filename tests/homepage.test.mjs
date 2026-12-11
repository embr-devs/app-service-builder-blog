import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

async function setupIntroPlayer({ paused = true, currentTime = 0, rejectPlay = false } = {}) {
  const source = await readFile(new URL("../src/components/IntroFeature.astro", import.meta.url), "utf8");
  const script = source.match(/<script>([\s\S]*?)<\/script>/)[1];
  const listeners = {};
  const playButton = {
    hidden: true,
    addEventListener(name, callback) { listeners[`button:${name}`] = callback; },
  };
  const errorMessage = { hidden: true };
  const player = {
    paused, currentTime, focused: false, playCalls: 0,
    addEventListener(name, callback) { listeners[`video:${name}`] = callback; },
    focus() { this.focused = true; },
    async play() {
      this.playCalls++;
      if (rejectPlay) throw new Error("Playback blocked");
      this.paused = false;
      listeners["video:play"]();
    },
  };
  runInNewContext(ts.transpileModule(script, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText, {
    document: {
      activeElement: playButton,
      querySelector: selector => ({
        ".intro-feature-player": player,
        ".intro-feature-play": playButton,
        ".intro-feature-error": errorMessage,
      })[selector],
    },
  });
  return { player, playButton, errorMessage, listeners };
}

test("intro center play starts playback and hands off to the native controls", async () => {
  const { player, playButton, errorMessage, listeners } = await setupIntroPlayer();
  assert.equal(playButton.hidden, false);
  await listeners["button:click"]();
  assert.equal(player.playCalls, 1);
  assert.equal(playButton.hidden, true);
  assert.equal(player.focused, true);
  assert.equal(errorMessage.hidden, true);
});

test("native playback also dismisses the intro button and resumed playback does not show it", async () => {
  const { playButton, listeners } = await setupIntroPlayer();
  listeners["video:play"]();
  assert.equal(playButton.hidden, true);
  for (const state of [{ paused: false }, { currentTime: 10 }]) {
    assert.equal((await setupIntroPlayer(state)).playButton.hidden, true);
  }
});

test("failed intro playback keeps the play button available and reports the failure", async () => {
  const { playButton, errorMessage, listeners } = await setupIntroPlayer({ rejectPlay: true });
  await listeners["button:click"]();
  assert.equal(playButton.hidden, false);
  assert.equal(errorMessage.hidden, false);
  listeners["video:play"]();
  assert.equal(playButton.hidden, true);
  assert.equal(errorMessage.hidden, true);
});

test("homepage leads with the featured story and uses consistent article rows", async () => {
  const page = await readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8");
  assert.match(page, /<h1 class="sr-only">App Service Builder Blog<\/h1>/);
  assert.doesNotMatch(page, /journal-intro|Engineering notes, practical guides/);
  assert.doesNotMatch(page, /journal-identity|\/assets\/brand\/app-service-builder\.svg/);
  assert.ok(!page.includes("Explore Builder docs"));
  assert.match(page, /href=\{sitePath\("\/posts\.html"\)\}>Browse articles/);
  assert.match(page, /class="text-link journal-browse" href=\{sitePath\("\/posts\.html"\)\}/);
  assert.ok(page.indexOf("Browse articles") > page.indexOf('class="journal-latest-heading"'));
  assert.ok(page.indexOf("Browse articles") < page.indexOf('class="journal-list"'));
  assert.ok(!page.includes("Start building"));
  assert.ok(page.indexOf('<h1 class="sr-only">') < page.indexOf('class:list={["journal-feature"'));
  assert.ok(page.indexOf('class="journal-feature-art"') < page.indexOf('class="journal-feature-content"'));
  assert.ok(page.indexOf("<IntroFeature />") > page.indexOf('class:list={["journal-feature"'));
  assert.ok(page.indexOf("<IntroFeature />") < page.indexOf('class="journal-latest"'));
  assert.match(page, /recent\.slice\(0, 4\)\.map\(\(post\) => <PostCard post=\{post\} variant="row" showViews/);
  assert.doesNotMatch(page, /story-grid|compact-stories|masthead-purpose|art-caption/);
  assert.match(page, /<h2 id="latest-heading">Latest articles<\/h2>/);
  assert.doesNotMatch(page, /journal-topics|topicEntries|Browse by topic|topics below/);
  assert.ok(!page.includes("A little insight."));
});

test("homepage styling is isolated and keeps the established theme tokens", async () => {
  const page = await readFile(new URL("../src/pages/index.astro", import.meta.url), "utf8");
  const styles = await readFile(new URL("../src/styles/home.css", import.meta.url), "utf8");
  assert.match(page, /import "\.\.\/styles\/home\.css"/);
  assert.match(page, /class="page-shell home-journal"/);
  const selectors = styles.split("\n").filter(line => line.includes("{") && !line.startsWith("@"));
  assert.ok(selectors.length > 0);
  assert.ok(selectors.every(line => line.trimStart().startsWith(".home-journal ")));
  assert.doesNotMatch(styles, /#[0-9a-f]{3,8}\b/i);
  assert.doesNotMatch(styles, /journal-intro/);
  assert.match(styles, /@media \(max-width: 600px\)/);
  assert.match(styles, /@media \(max-width: 760px\)/);
  assert.match(styles, /\.journal-feature-text \{ grid-template-columns: minmax\(0, 1fr\)/);
  assert.match(styles, /\.intro-feature \{ display: grid; grid-template-columns:/);
  assert.doesNotMatch(styles, /width: min\(100%, 240px\)/);
});

test("desktop, mobile and footer share the platform link registry", async () => {
  const header = await readFile(new URL("../src/components/Header.astro", import.meta.url), "utf8");
  const footer = await readFile(new URL("../src/components/Footer.astro", import.meta.url), "utf8");
  assert.match(header, /class="product-link" href=\{productLink\.href\}/);
  assert.match(header, /class="mobile-product" href=\{productLink\.href\}/);
  assert.match(footer, /class="footer-archive footer-product" href=\{productLink\.href\}/);
  assert.match(header, /\{productLink\.label\}/);
  assert.match(footer, /href=\{productLink\.href\} target="_blank" rel="noopener noreferrer">Start building/);
});

test("article rows stretch the native title link while keeping metadata links independent", async () => {
  const styles = await readFile(new URL("../src/styles/global.css", import.meta.url), "utf8");
  assert.match(styles, /\.post-card-row \{ position: relative;/);
  assert.match(styles, /\.post-card-row h3 a::after \{ content: ""; position: absolute; inset: 0; cursor: pointer;/);
  assert.match(styles, /\.post-card-row:has\(h3 a:focus-visible\) \{ outline: 2px solid var\(--violet\)/);
  assert.match(styles, /\.post-card-row \.post-card-bottom a \{ position: relative; z-index: 1;/);
});
