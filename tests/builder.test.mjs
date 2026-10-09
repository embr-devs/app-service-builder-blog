import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, mkdir, writeFile, readFile, realpath, rm, symlink } from "node:fs/promises";
import { tmpdir, homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { stageBuilderOutput } from "../scripts/stage-builder.mjs";

test("Builder staging publishes only the finished static output and refuses stale destinations", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "builder-blog-test-"));
  t.after(() => rm(root, { recursive: true }));
  const source = join(root, "source");
  const destination = join(root, "output");
  await mkdir(join(source, "assets"), { recursive: true });
  await writeFile(join(source, "index.html"), "<h1>Blog</h1>");
  await writeFile(join(source, "assets", "site.css"), "body {}");
  const output = await stageBuilderOutput({ source, destination });
  assert.equal(output, join(await realpath(destination), "dist"));
  assert.equal(await readFile(join(output, "index.html"), "utf8"), "<h1>Blog</h1>");
  assert.equal(await readFile(join(output, "assets", "site.css"), "utf8"), "body {}");
  await assert.rejects(stageBuilderOutput({ source, destination }), /already exists/);
});

test("Builder staging rejects missing, relative, root, home, and source-overlapping destinations", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "builder-blog-safety-"));
  t.after(() => rm(root, { recursive: true }));
  const source = join(root, "source");
  await mkdir(source);
  await writeFile(join(source, "index.html"), "ok");
  for (const destination of ["", "relative", "/", homedir()]) {
    await assert.rejects(stageBuilderOutput({ source, destination }));
  }
  const project = fileURLToPath(new URL("../", import.meta.url));
  await assert.rejects(stageBuilderOutput({ source, destination: resolve(project) }), /must not/);
  await assert.rejects(stageBuilderOutput({ source, destination: source }), /overlapping/);
});

test("Builder staging rejects a symlink resolving to the project directory", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "builder-blog-symlink-"));
  t.after(() => rm(root, { recursive: true }));
  const source = join(root, "source");
  await mkdir(source);
  await writeFile(join(source, "index.html"), "ok");
  const destination = join(root, "linked");
  await symlink(fileURLToPath(new URL("../", import.meta.url)), destination, "dir");
  await assert.rejects(stageBuilderOutput({ source, destination }), /unsafe/);
});
