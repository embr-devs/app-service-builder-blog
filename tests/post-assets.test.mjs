import assert from "node:assert/strict";
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { withoutBasePath } from "../src/lib/base-path.mjs";
import { publishedPostSlugs } from "../api/published-posts.mjs";
import { stageBuilderOutput } from "../scripts/stage-builder.mjs";

test("real Markdown/MDX builds emit colocated media with stable URLs at root and under a base path", { timeout: 120_000 }, async (t) => {
  const root = await mkdtemp(join(tmpdir(), "builder-post-assets-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const repository = new URL("../", import.meta.url);
  for (const name of ["src", "public", "scripts", "api", "astro.config.mjs", "tsconfig.json", "package.json"]) {
    await cp(new URL(name, repository), join(root, name), {
      recursive: true,
      filter: source => !source.split(/[\\/]/).includes("node_modules"),
    });
  }
  await symlink(fileURLToPath(new URL("node_modules", repository)), join(root, "node_modules"), "dir");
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
  for (const base of ["/", "/blog/"]) {
    const env = { BLOG_BASE_PATH: base, SITE_URL: "https://blog.example", BLOG_PREVIEW_DRAFTS: "1" };
    const build = run([cli, "build"], env);
    assert.equal(build.status, 0, build.stdout + build.stderr);
    const output = join(root, "dist");
    const search = JSON.parse(await readFile(join(output, "search-index.json"), "utf8"));
    assert.deepEqual(publishedPostSlugs(search), ["layout-md", "layout-mdx"]);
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
      assert.ok(coverTag?.includes(`src="${new URL(socialImage).pathname}"`), `Cover and social image differ: ${coverTag} / ${socialImage}`);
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
  }
  await rm(join(root, "src/content/posts/2026/11/layout-md/media/cover.svg"));
  const missing = run([cli, "build"], { BLOG_BASE_PATH: "/", SITE_URL: "https://blog.example" });
  assert.notEqual(missing.status, 0, "A missing colocated cover must fail the build.");
  assert.match(missing.stdout + missing.stderr, /cover\.svg/);
});
