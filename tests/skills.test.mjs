import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { test } from "node:test";

for (const name of ["write-builder-article", "review-builder-article", "generate-builder-cover"]) {
  test(`${name} has discoverable skill metadata and working repository references`, async () => {
    const directory = resolve(".github/skills", name);
    const source = await readFile(resolve(directory, "SKILL.md"), "utf8");
    const header = source.match(/^---\n([\s\S]*?)\n---\n/);
    assert.ok(header, "SKILL.md must start with YAML frontmatter.");
    assert.match(header[1], new RegExp(`^name: ${name}$`, "m"));
    assert.match(header[1], /^description: "[^"\n]+"/m, "Use a descriptive, quoted single-line trigger description.");
    assert.ok(name.length <= 64);
    for (const [, path] of source.matchAll(/`((?:src\/|README\.md|\.\.\/)[^`<>]*)`/g)) {
      const target = path.startsWith("../") ? resolve(directory, path) : resolve(path);
      await stat(target);
    }

    for (const command of ["npm run check", "npm test", "npm run build", "npm run verify:output"]) {
      assert.ok(source.includes(command), `${name} omits required command: ${command}`);
    }
    assert.ok(source.includes("BLOG_PREVIEW_DRAFTS=1 npm run dev"));
  });

}

test("authoring, review and cover skills explain scheduling without granting publication or cloud permissions", async () => {
  for (const name of ["write-builder-article", "review-builder-article", "generate-builder-cover"]) {
    const source = await readFile(resolve(".github/skills", name, "SKILL.md"), "utf8");
    assert.ok(source.includes("publishAt"), `${name} must describe scheduled articles.`);
    assert.ok(source.includes("BLOG_PUBLICATION_CUTOFF"), `${name} must preserve the shared cutoff.`);
  }
  for (const name of ["write-builder-article", "review-builder-article"]) {
    const source = await readFile(resolve(".github/skills", name, "SKILL.md"), "utf8");
    assert.match(source, /hourly/);
    assert.match(source, /OIDC/);
    assert.match(source, /app-scoped Contributor/);
    assert.match(source, /blank/);
  }
});

test("article creation and review share the cover standard and generation workflow", async () => {
  const write = await readFile(resolve(".github/skills/write-builder-article/SKILL.md"), "utf8");
  const cover = await readFile(resolve(".github/skills/generate-builder-cover/SKILL.md"), "utf8");
  const review = await readFile(resolve(".github/skills/review-builder-article/SKILL.md"), "utf8");
  const design = await readFile(resolve("DESIGN.md"), "utf8");
  assert.ok(write.includes("`generate-builder-cover` by default"));
  assert.ok(write.includes("../generate-builder-cover/SKILL.md"));
  assert.ok(cover.includes("`DESIGN.md` is the single authority"));
  assert.ok(cover.includes("src: ./media/cover.svg"));
  assert.ok(cover.includes("descriptive `alt` text"));
  assert.ok(write.includes("YYYY/MM/<lowercase-hyphenated-slug>/index.md"));
  assert.ok(review.includes("Cover consistency"));
  assert.ok(design.includes("## Article cover standard"));
  for (const color of ["#F0ECF8", "#442679", "#EAF2ED", "#365943", "#F3EEE5", "#715C41"]) {
    assert.ok(design.includes(color), `Missing palette color ${color}`);
  }
});
