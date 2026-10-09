import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { test } from "node:test";

for (const name of ["write-builder-article", "review-builder-article"]) {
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
