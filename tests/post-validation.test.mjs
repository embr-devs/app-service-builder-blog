import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { MIN_BODY_WORDS, validatePostBody } from "../scripts/validate-posts.mjs";

const prose = "Builder turns a repository into a running app with clear evidence. ".repeat(20);
const post = (body, { draft = false } = {}) => `---\ntitle: "Example"\ndraft: ${draft}\n---\n\n${prose}\n\n${body}\n`;
const check = (body, options) => validatePostBody({ source: post(body, options), mediaFiles: ["diagram.svg", "shot.png"] });

test("a well-formed published body passes, including MDX image imports and headings inside code", () => {
  assert.deepEqual(check([
    "## Section", "### Detail", "## Next",
    "![A diagram of the flow.](./media/diagram.svg)",
    '![Screenshot.](<./media/shot.png> "Title")',
    'import shot from "./media/shot.png";',
    '<Image\n  src={shot}\n  alt="Imported screenshot."\n/>',
    "```md\n# Not a heading\n![](missing.png)\n```",
    "<!-- # hidden\n![](missing.png) -->",
    "Inline `# code` and `![](x.png)` are ignored.",
  ].join("\n\n")), []);
});

test("body headings may not duplicate the layout H1 or skip levels", () => {
  assert.match(check("# Example").join("\n"), /Remove the body H1/);
  assert.match(check("Example\n=======").join("\n"), /Remove the body H1/);
  assert.match(check("<h1>Example</h1>").join("\n"), /Remove the body H1/);
  assert.match(check("### Too deep").join("\n"), /H1 to H3/);
  assert.match(check("## A\n\n#### B").join("\n"), /H2 to H4/);
  assert.deepEqual(check("## A\n\n### B\n\n#### C\n\n## D"), []);
});

test("body images need alt text and an existing colocated media file", () => {
  const issues = (body) => check(body).join("\n");
  assert.match(issues("![](./media/diagram.svg)"), /needs alt text/);
  assert.match(issues("![ ](./media/diagram.svg)"), /needs alt text/);
  assert.match(issues("![Missing.](./media/missing.png)"), /does not exist in this post's media/);
  assert.match(issues("![Remote.](https://example.com/a.png)"), /colocated \.\/media/);
  assert.match(issues("![Escapes.](./media/../other.png)"), /colocated \.\/media/);
  assert.match(issues("![Ref.][shot]\n\n[shot]: ./media/shot.png"), /reference-style/);
  assert.match(issues('<img src="./media/shot.png">'), /<img> needs non-empty alt/);
  assert.match(issues('<img src="./media/shot.png" alt="">'), /<img> needs non-empty alt/);
  assert.match(issues('<img src="./media/nope.png" alt="Nope.">'), /does not exist/);
  assert.match(issues('<Image src={shot} alt="Shot." />'), /must be imported/);
  assert.match(issues('import shot from "../shared/shot.png";\n\n<Image src={shot} alt="Shot." />'), /colocated/);
});

test("published stubs fail the minimum length while drafts skip every body check", () => {
  const stub = validatePostBody({ source: "---\ntitle: Stub\ndraft: false\n---\n\nTODO: write this.\n", mediaFiles: [] });
  assert.match(stub.join("\n"), new RegExp(`at least ${MIN_BODY_WORDS}`));
  const implicit = validatePostBody({ source: "---\ntitle: Stub\n---\n\nTODO\n", mediaFiles: [] });
  assert.equal(implicit.length, 1, "Omitted draft means published.");
  const draft = "---\ntitle: Stub\ndraft: true\n---\n\n# TODO\n\n#### x\n\n![](./media/none.png)\n";
  assert.deepEqual(validatePostBody({ source: draft, mediaFiles: [] }), []);
});

test("the CLI reports file paths and fails on invalid published posts", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "post-validation-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const directory = join(root, "2026/12/example");
  await mkdir(join(directory, "media"), { recursive: true });
  await writeFile(join(directory, "media/diagram.svg"), "<svg/>");
  await writeFile(join(directory, "index.md"), post("## Fine\n\n![Diagram.](./media/diagram.svg)"));
  const cli = fileURLToPath(new URL("../scripts/validate-posts.mjs", import.meta.url));
  const ok = spawnSync(process.execPath, [cli, root], { encoding: "utf8" });
  assert.equal(ok.status, 0, ok.stderr);
  await writeFile(join(directory, "index.mdx"), post("# Duplicate title"));
  const bad = spawnSync(process.execPath, [cli, root], { encoding: "utf8" });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /2026\/12\/example\/index\.mdx: line \d+: Remove the body H1/);
});
