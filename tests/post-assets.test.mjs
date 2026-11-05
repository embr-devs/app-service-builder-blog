import assert from "node:assert/strict";
import { cp, mkdir, mkdtemp, readdir, readFile, realpath, rm, symlink, writeFile, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn, spawnSync } from "node:child_process";
import { test } from "node:test";
import { withoutBasePath } from "../src/lib/base-path.mjs";
import { publishedPostSlugs } from "../api/published-posts.mjs";
import { stageBuilderOutput } from "../scripts/stage-builder.mjs";

test("real Markdown/MDX builds emit colocated media with stable URLs at root and under a base path", { timeout: 120_000 }, async (t) => {
  const root = await realpath(await mkdtemp(join(tmpdir(), "builder-post-assets-")));
  t.after(() => rm(root, { recursive: true, force: true }));
  const repository = new URL("../", import.meta.url);
  for (const name of ["src", "public", "scripts", "api", "astro.config.mjs", "tsconfig.json", "package.json"]) {
    await cp(new URL(name, repository), join(root, name), {
      recursive: true,
      filter: source => !source.split(/[\\/]/).includes("node_modules"),
    });
  }
  for (const [slug, publishAt, draft] of [
    ["layout-scheduled", "2020-06-01T00:00:00Z", false],
    ["layout-future", "2099-01-01T00:00:00Z", false],
    ["layout-draft-scheduled", "2020-01-01T00:00:00Z", true],
  ]) {
    const directory = join(root, "src/content/posts/2026/11", slug);
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, "index.md"), `---
title: "${slug}"
summary: "A scheduled build fixture."
date: 2026-11-17
publishAt: "${publishAt}"
author: jordan-selig
tags: [engineering]
draft: ${draft}
---

## Scheduling

A scheduled article body.
`);
  }
  await mkdir(join(root, "node_modules"));
  // Share installed packages, but keep Astro/Vite's mutable caches isolated.
  for (const entry of await readdir(new URL("node_modules", repository), { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
    await symlink(fileURLToPath(new URL(`node_modules/${entry.name}`, repository)),
      join(root, "node_modules", entry.name), "dir");
  }
  const cover = await readFile(new URL("src/content/posts/2026/11/introducing-app-service-builder/media/announcement-cover.svg", repository), "utf8");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64");
  for (const extension of ["md", "mdx"]) {
    const directory = join(root, "src/content/posts/2026/11", `layout-${extension}`);
    await mkdir(join(directory, "media"), { recursive: true });
    await writeFile(join(directory, "media/cover.svg"), cover);
    await writeFile(join(directory, "media/example.png"), png);
    const jsx = extension === "mdx"
      ? '\nimport { Image } from "astro:assets";\nimport example from "./media/example.png";\n\n<Image src={example} alt="Imported JSX example" />\n'
      : "";
    await writeFile(join(directory, `index.${extension}`), `---
title: "Layout ${extension}"
summary: "A build-only media fixture."
date: 2026-11-17
author: jordan-selig
tags: [engineering]
draft: false
demo: false
image:
  src: ./media/cover.svg
  alt: "Source becomes a running app."
---

## Local media

![Body example](./media/example.png)

[Roadmap](/roadmap.html)
${jsx}`);
  }
  const run = (args, env) => spawnSync(process.execPath, args, {
    cwd: root, env: { ...process.env, ...env }, encoding: "utf8", timeout: 60_000,
  });
  const astro = JSON.parse(await readFile(new URL("node_modules/astro/package.json", repository), "utf8"));
  const cli = fileURLToPath(new URL(`node_modules/astro/${astro.bin.astro}`, repository));
  const checkApiPackage = async (env, expected) => {
    const destination = await realpath(await mkdtemp(join(tmpdir(), "builder-scheduled-api-")));
    t.after(() => rm(destination, { recursive: true, force: true }));
    const packaged = run([join(root, "scripts/stage-api.mjs")], { ...env, DESTINATION_DIR: destination });
    assert.equal(packaged.status, 0, packaged.stdout + packaged.stderr);
    assert.deepEqual(JSON.parse(await readFile(join(destination, "api/published-posts.json"), "utf8")), expected);
    assert.deepEqual(JSON.parse(await readFile(join(destination, "dist/publication.json"), "utf8")).posts, expected);
  };
  for (const base of ["/", "/blog/"]) {
    const env = {
      BLOG_BASE_PATH: base, SITE_URL: "https://blog.example", BLOG_PREVIEW_DRAFTS: "1",
      BLOG_PUBLICATION_CUTOFF: "2020-05-01T00:00:00Z",
    };
    const build = run([cli, "build"], env);
    assert.equal(build.status, 0, build.stdout + build.stderr);
    const social = run([join(root, "scripts/generate-social-images.mjs")], env);
    assert.equal(social.status, 0, social.stdout + social.stderr);
    const output = join(root, "dist");
    const search = JSON.parse(await readFile(join(output, "search-index.json"), "utf8"));
    assert.deepEqual(publishedPostSlugs(search), ["layout-md", "layout-mdx"]);
    assert.deepEqual(JSON.parse(await readFile(join(output, "publication.json"), "utf8")).posts, ["layout-md", "layout-mdx"]);
    for (const slug of ["layout-scheduled", "layout-future", "layout-draft-scheduled"]) {
      await assert.rejects(stat(join(output, "posts", `${slug}.html`)), { code: "ENOENT" });
      for (const path of ["index.html", "posts.html", "topics.html", "topics/engineering.html", "posts/layout-md.html", "search-index.json", "publication.json"]) {
        assert.ok(!(await readFile(join(output, path), "utf8")).includes(slug), `${slug} leaked into ${path}`);
      }
    }
    for (const slug of ["layout-md", "layout-mdx"]) {
      const html = await readFile(join(output, "posts", `${slug}.html`), "utf8");
      assert.ok(html.includes(`data-term="/posts/${slug}.html"`));
      assert.ok(html.includes(`data-slug="${slug}"`));
      assert.ok(html.includes(`href="${base}roadmap.html"`));
      assert.ok(html.includes(`href="https://blog.example${base}posts/${slug}.html"`));
      assert.doesNotMatch(html, /\/posts\/2026\/|\/media\/example\.png/);
      const socialImage = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
      assert.ok(socialImage?.startsWith(`https://blog.example${base}_astro/`));
      const coverTag = html.match(/<figure class="article-illustration">\s*(<img\b[^>]*>)/)?.[1];
      const socialPath = new URL(socialImage).pathname;
      assert.ok(socialPath.endsWith(".svg.social.png"));
      assert.ok(coverTag?.includes(`src="${socialPath.slice(0, -".social.png".length)}"`),
        `Social image must derive from the visible cover: ${coverTag} / ${socialImage}`);
      const socialPng = await readFile(join(output, withoutBasePath(socialPath, base)));
      assert.equal(socialPng.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
      assert.equal(socialPng.readUInt32BE(16), 1200);
      assert.equal(socialPng.readUInt32BE(20), 630);
      assert.ok(html.includes('property="og:image:alt" content="Source becomes a running app."'));
      const body = html.split('<article class="article-body">')[1].split("</article>")[0];
      const images = [...body.matchAll(/<img\b[^>]*>/g)].map(([tag]) => tag);
      assert.ok(images.some(tag => tag.includes('alt="Body example"')));
      if (slug === "layout-mdx") assert.ok(images.some(tag => tag.includes('alt="Imported JSX example"')));
      for (const tag of images) {
        const src = tag.match(/\bsrc="([^"]+)"/)?.[1];
        assert.ok(src?.startsWith(`${base}_astro/`), `Incorrect emitted image URL: ${src}`);
        const path = withoutBasePath(src, base);
        assert.ok((await stat(join(output, path))).isFile());
      }
    }
    const home = await readFile(join(output, "index.html"), "utf8");
    const archive = await readFile(join(output, "posts.html"), "utf8");
    assert.match(home, /class="journal-feature-art"[^>]*>\s*<img[^>]*src="[^"]*_astro\//);
    assert.match(archive, /class="post-art[^"]*"[^>]*>\s*<img[^>]*src="[^"]*_astro\//);
    const verify = run([join(root, "scripts/verify-output.mjs")], env);
    assert.equal(verify.status, 0, verify.stdout + verify.stderr);
    const staged = await stageBuilderOutput({ source: output, destination: join(root, base === "/" ? "root-package" : "base-package") });
    assert.deepEqual(await readFile(join(staged, "posts/layout-md.html")), await readFile(join(output, "posts/layout-md.html")));
    if (base === "/blog/") await checkApiPackage(env, ["layout-md", "layout-mdx"]);
  }
  const dueEnv = {
    BLOG_BASE_PATH: "/blog/", SITE_URL: "https://blog.example",
    BLOG_PUBLICATION_CUTOFF: "2020-06-01T00:00:00Z",
  };
  const due = run([cli, "build"], dueEnv);
  assert.equal(due.status, 0, due.stdout + due.stderr);
  const socialDue = run([join(root, "scripts/generate-social-images.mjs")], dueEnv);
  assert.equal(socialDue.status, 0, socialDue.stdout + socialDue.stderr);
  assert.deepEqual(JSON.parse(await readFile(join(root, "dist/publication.json"), "utf8")).posts,
    ["layout-md", "layout-mdx", "layout-scheduled"]);
  assert.ok((await readFile(join(root, "dist/posts/layout-scheduled.html"), "utf8")).includes("A scheduled article body."));
  const verifyDue = run([join(root, "scripts/verify-output.mjs")], dueEnv);
  assert.equal(verifyDue.status, 0, verifyDue.stdout + verifyDue.stderr);
  await checkApiPackage(dueEnv, ["layout-md", "layout-mdx", "layout-scheduled"]);
  const unconfigured = run([cli, "build"], { ...dueEnv, BLOG_PUBLICATION_CUTOFF: "", DESTINATION_DIR: join(root, "not-staged") });
  assert.notEqual(unconfigured.status, 0, "Builder must not independently time scheduled component builds.");
  assert.match(unconfigured.stdout + unconfigured.stderr, /require BLOG_PUBLICATION_CUTOFF/);
  const preview = spawn(process.execPath, [cli, "dev", "--host", "127.0.0.1", "--port", "0"], {
    cwd: root, env: { ...process.env, ...dueEnv, BLOG_PREVIEW_DRAFTS: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  t.after(() => preview.kill("SIGTERM"));
  const previewOrigin = await new Promise((resolve, reject) => {
    let output = "";
    const timeout = setTimeout(() => reject(new Error(`Preview did not start: ${output}`)), 20_000);
    preview.on("error", (error) => { clearTimeout(timeout); reject(error); });
    preview.on("exit", (code) => { clearTimeout(timeout); reject(new Error(`Preview exited ${code}: ${output}`)); });
    const observe = (chunk) => {
      output += chunk;
      const url = output.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
      if (url) { clearTimeout(timeout); resolve(url); }
    };
    preview.stdout.on("data", observe);
    preview.stderr.on("data", observe);
  });
  const previewArticle = await fetch(`${previewOrigin}/blog/posts/layout-future.html`);
  assert.equal(previewArticle.status, 200);
  const previewHtml = await previewArticle.text();
  assert.match(previewHtml, /Local draft preview|draft-preview-notice/);
  assert.match(previewHtml, /noindex, nofollow/);
  assert.doesNotMatch(previewHtml, /data-slug="layout-future"|id="comments-heading"/);
  for (const path of ["search-index.json", "publication.json"]) {
    const response = await fetch(`${previewOrigin}/blog/${path}`);
    assert.equal(response.status, 200);
    assert.ok(!(await response.text()).includes("layout-future"), `Future post leaked into preview ${path}`);
  }
  const exited = new Promise((resolve) => preview.once("exit", resolve));
  preview.kill("SIGTERM");
  await exited;
  await rm(join(root, "src/content/posts/2026/11/layout-md/media/cover.svg"));
  const missing = run([cli, "build"], { BLOG_BASE_PATH: "/", SITE_URL: "https://blog.example" });
  assert.notEqual(missing.status, 0, "A missing colocated cover must fail the build.");
  assert.match(missing.stdout + missing.stderr, /cover\.svg/);
});
