import assert from "node:assert/strict";
import { test } from "node:test";
import { postUrl, topicUrl, formatDate, readingTime } from "../src/lib/format.ts";
import { matchesPost } from "../src/lib/search.ts";
import { isAuthorId } from "../src/data/authors.ts";
import { isTopicId } from "../src/data/topics.ts";

test("all generated article and topic links use explicit safe HTML file paths", () => {
  assert.equal(postUrl("getting-started"), "/posts/getting-started.html");
  assert.equal(topicUrl("developer-experience"), "/topics/developer-experience.html");
  for (const slug of ["../secret", "UPPER", "with space", "a/b", "", "already.html", "bad--slug"]) {
    assert.throws(() => postUrl(slug), /Invalid route slug/);
  }
});

test("dates are timezone-independent and short articles have a minimum reading time", () => {
  assert.equal(formatDate(new Date("2026-10-09T00:00:00Z")), "Oct 9, 2026");
  assert.equal(readingTime(""), 1);
  assert.equal(readingTime("word ".repeat(401)), 3);
  assert.equal(readingTime(`A short article.\n\`\`\`js\n${"code ".repeat(600)}\n\`\`\``), 1);
});

const post = {
  title: "A small manifest",
  summary: "A practical introduction to building static apps.",
  tags: ["getting-started", "tutorials"],
};

test("search is case-insensitive, matches all terms, and searches topic labels", () => {
  assert.equal(matchesPost(post, "  SMALL static  ", ""), true);
  assert.equal(matchesPost(post, "getting started", ""), true);
  assert.equal(matchesPost(post, "static nonexistent", ""), false);
  assert.equal(matchesPost(post, "<script>", ""), false);
});

test("topic and search filters combine rather than override each other", () => {
  assert.equal(matchesPost(post, "", ""), true);
  assert.equal(matchesPost(post, "manifest", "tutorials"), true);
  assert.equal(matchesPost(post, "manifest", "engineering"), false);
  assert.equal(matchesPost(post, "nonexistent", "tutorials"), false);
});

test("author and topic references require known own properties", () => {
  assert.equal(isAuthorId("jordan-selig"), true);
  assert.equal(isAuthorId("demo-editor"), false);
  assert.equal(isAuthorId("toString"), false);
  assert.equal(isTopicId("engineering"), true);
  assert.equal(isTopicId("constructor"), false);
});
