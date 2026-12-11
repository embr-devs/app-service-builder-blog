import assert from "node:assert/strict";
import { cp, mkdir, mkdtemp, readdir, readFile, realpath, rm, symlink, writeFile, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { withoutBasePath } from "../src/lib/base-path.mjs";
import { publishedPostSlugs } from "../api/published-posts.mjs";
import { stageBuilderOutput } from "../scripts/stage-builder.mjs";
import sharp from "sharp";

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
  await mkdir(join(root, "node_modules"));
  // Share installed packages, but keep Astro/Vite's mutable caches isolated.
  for (const entry of await readdir(new URL("node_modules", repository), { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
    await symlink(fileURLToPath(new URL(`node_modules/${entry.name}`, repository)),
      join(root, "node_modules", entry.name), "dir");
  }
  const cover = await readFile(new URL("src/content/posts/2026/11/introducing-app-service-builder/media/announcement-cover.svg", repository), "utf8");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64");
  const jpeg = await sharp(png).resize(960, 540).jpeg().toBuffer();
  for (const extension of ["md", "mdx"]) {
    const directory = join(root, "src/content/posts/2026/11", `layout-${extension}`);
    await mkdir(join(directory, "media"), { recursive: true });
    await writeFile(join(directory, "media/cover.svg"), cover);
    await writeFile(join(directory, "media/cover.jpg"), jpeg);
    await writeFile(join(directory, "media/example.png"), png);
    const jsx = extension === "mdx"
      ? '\nimport { Image } from "astro:assets";\nimport example from "./media/example.png";\n\n<Image src={example} alt="Imported JSX example" />\n'
      : "";
    await writeFile(join(directory, `index.${extension}`), `---
title: "Layout ${extension}"
summary: "A build-only media fixture that exercises colocated covers and body images."
date: 2026-11-17
author: jordan-selig
tags: [engineering]
draft: false
demo: false
image:
  src: ./media/cover.${extension === "mdx" ? "jpg" : "svg"}
  alt: "Source becomes a running app."
${extension === "mdx" ? '  caption: "Approved episode thumbnail."\n' : ""}
---

## Local media

![Body example](./media/example.png)

[Roadmap](/roadmap.html)
${jsx}`);
  }
  const run = (args, env) => spawnSync(process.execPath, args, {
    cwd: root, env: { ...process.env, ...env }, encoding: "utf8", timeout: 60_000,
  });
  const cli = join(root, "scripts/astro.mjs");
  const configSource = await readFile(join(root, "astro.config.mjs"), "utf8");
  assert.doesNotMatch(configSource.split("export default defineConfig(")[1], /^\s{2}base\s*[:,]/m,
    "Builder requires the Astro base to come from the build command, not astro.config.mjs.");
  for (const base of ["/", "/blog/"]) {
    const env = { BLOG_BASE_PATH: base, SITE_URL: "https://blog.example", BLOG_PREVIEW_DRAFTS: "1" };
    const build = run([cli, "build"], env);
    assert.equal(build.status, 0, build.stdout + build.stderr);
    const social = run([join(root, "scripts/generate-social-images.mjs")], env);
    assert.equal(social.status, 0, social.stdout + social.stderr);
    const output = join(root, "dist");
    const search = JSON.parse(await readFile(join(output, "search-index.json"), "utf8"));
    assert.deepEqual(publishedPostSlugs(search), [
      "building-builder-in-the-agentic-age", "get-started-with-builder-podcast", "hosting-this-blog-on-builder", "introducing-app-service-builder",
      "introducing-connections", "is-builder-right-for-this-app", "layout-md", "layout-mdx",
      "start-with-azure-app-platform",
    ]);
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
      assert.ok(socialPath.endsWith(".social.png"));
      if (slug === "layout-mdx") {
        assert.ok(coverTag.includes('width="960" height="540"'), "JPEG hero must retain its native ratio.");
        assert.match(html, /<figcaption>Approved episode thumbnail\.<\/figcaption>/);
      } else {
        assert.ok(socialPath.endsWith(".svg.social.png"));
      }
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
    const player = home.match(/<video\b[^>]*class="intro-feature-player"[^>]*>/)?.[0];
    assert.ok(player);
    assert.match(player, /\bpreload="none"/);
    assert.match(player, /\bcrossorigin="anonymous"/);
    assert.doesNotMatch(player, /\b(?:autoplay|loop)\b/);
    const mediaBase = "https://builder-docs-media-unvll6ngy6gdc-h6gwfde6cpe7c3by.b01.azurefd.net/videos/meet-app-service-builder-v1";
    for (const [markup, attribute, filename] of [
      [player, "src", ".mp4"],
      [player, "poster", ".jpg"],
      [home.match(/<track\b[^>]*kind="captions"[^>]*>/)?.[0], "src", ".en.vtt"],
    ]) {
      assert.ok(markup?.includes(`${attribute}="${mediaBase}${filename}"`));
    }
    assert.ok(home.includes(`href="${mediaBase}.mp4"`), "The fallback link must open the hosted video.");
    assert.doesNotMatch(home, /assets\/video\/builder-intro/);
    await assert.rejects(stat(join(output, "assets/video")), { code: "ENOENT" });
    const archive = await readFile(join(output, "posts.html"), "utf8");
    const launchUrl = `${base}posts/introducing-app-service-builder.html`;
    assert.ok(home.includes(`href="${launchUrl}"`), "The homepage must feature the launch article.");
    assert.ok(archive.includes(`href="${launchUrl}"`), "The archive must include the launch article.");
    for (const topic of ["getting-started", "developer-experience"]) {
      const html = await readFile(join(output, "topics", `${topic}.html`), "utf8");
      assert.ok(html.includes(`href="${launchUrl}"`), `The launch article must appear in ${topic}.`);
    }
    const launch = await readFile(join(output, "posts/introducing-app-service-builder.html"), "utf8");
    assert.match(launch, /<h1[^>]*>Introducing Azure App Service Builder: From code to a running app<\/h1>/);
    assert.doesNotMatch(launch, /noindex|class="draft-preview-notice"|Editorial checklist before merging/);
    assert.ok(launch.includes('data-term="/posts/introducing-app-service-builder.html"'));
    assert.ok(launch.includes('data-slug="introducing-app-service-builder"'));
    const fitSlug = "is-builder-right-for-this-app";
    const fitUrl = `${base}posts/${fitSlug}.html`;
    const fit = await readFile(join(output, "posts", `${fitSlug}.html`), "utf8");
    const newPostUrl = `${base}posts/building-builder-in-the-agentic-age.html`;
    assert.ok(home.includes(`href="${newPostUrl}"`), "The homepage must include the newly published article.");
    assert.ok(archive.includes(`href="${newPostUrl}"`), "The archive must include the newly published article.");
    assert.ok(archive.includes(`href="${fitUrl}"`));
    for (const topic of ["getting-started", "engineering"]) {
      const html = await readFile(join(output, "topics", `${topic}.html`), "utf8");
      assert.ok(html.includes(`href="${fitUrl}"`), `The fit guide must appear in ${topic}.`);
    }
    assert.match(fit, /<h1[^>]*>Is Builder right for this app\? Build it, try it, find your fit<\/h1>/);
    assert.doesNotMatch(fit, /noindex|class="draft-preview-notice"|Editorial draft|preview environments/i);
    assert.ok(fit.includes('data-term="/posts/is-builder-right-for-this-app.html"'));
    assert.ok(fit.includes('data-slug="is-builder-right-for-this-app"'));
    assert.ok(fit.includes('href="https://github.com/microsoft/azure-app-service-builder/issues/new?template=02-feature-request.yml"'));
    const fitBody = fit.split('<article class="article-body">')[1].split("</article>")[0];
    const fitImages = [...fitBody.matchAll(/<img\b[^>]*>/g)].map(([tag]) => tag);
    assert.equal(fitImages.length, 2, "Publish both the hero and the decision flow.");
    assert.ok(fitImages.some(tag => tag.includes('alt="Decision flow:')));
    for (const tag of fitImages) {
      const src = tag.match(/\bsrc="([^"]+)"/)?.[1];
      assert.ok(src?.startsWith(`${base}_astro/`), `Incorrect fit-guide image URL: ${src}`);
      assert.ok((await stat(join(output, withoutBasePath(src, base)))).isFile());
    }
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
