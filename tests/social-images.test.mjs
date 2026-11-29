import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import sharp from "sharp";
import { generateSocialImages } from "../scripts/generate-social-images.mjs";

test("root and prefixed builds emit local opaque PNG previews from the same artwork", async () => {
  for (const base of ["/", "/blog/"]) {
    const root = await mkdtemp(join(tmpdir(), "blog-social-"));
    try {
      await mkdir(join(root, "assets"));
      await writeFile(join(root, "assets/cover.svg"),
        '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="680"><rect width="960" height="680" fill="#F0ECF8"/></svg>');
      await writeFile(join(root, "index.html"),
        `<meta property="og:image" content="https://blog.example${base}assets/cover.svg.social.png">`);
      assert.equal(await generateSocialImages(root, base), 1);
      const metadata = await sharp(join(root, "assets/cover.svg.social.png")).metadata();
      assert.equal(metadata.format, "png");
      assert.equal(metadata.width, 1200);
      assert.equal(metadata.height, 630);
      assert.equal(metadata.hasAlpha, false);
    } finally { await rm(root, { recursive: true, force: true }); }
  }
});

test("social previews fail on missing artwork or an image URL outside the public prefix", async () => {
  const root = await mkdtemp(join(tmpdir(), "blog-social-"));
  try {
    await writeFile(join(root, "index.html"),
      '<meta property="og:image" content="https://blog.example/assets/missing.svg.social.png">');
    await assert.rejects(generateSocialImages(root, "/blog/"), /Invalid social image URL/);
    await assert.rejects(generateSocialImages(root, "/"), /Input file is missing/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("the default Builder logo is contained with white padding rather than cropped", async () => {
  const root = await mkdtemp(join(tmpdir(), "blog-social-"));
  try {
    await mkdir(join(root, "assets/brand"), { recursive: true });
    await sharp({ create: { width: 100, height: 100, channels: 4, background: "#0078D4" } })
      .png().toFile(join(root, "assets/brand/logo.png"));
    await writeFile(join(root, "index.html"),
      '<meta property="og:image" content="https://blog.example/blog/assets/brand/logo.png.social.png">');
    await generateSocialImages(root, "/blog/");
    const { data, info } = await sharp(join(root, "assets/brand/logo.png.social.png"))
      .removeAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.width, 1200);
    assert.equal(info.height, 630);
    assert.deepEqual([...data.subarray(0, 3)], [255, 255, 255]);
    const center = (315 * info.width + 600) * info.channels;
    assert.deepEqual([...data.subarray(center, center + 3)], [0, 120, 212]);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("social metadata declares raster dimensions and accessible image descriptions", async () => {
  const layout = await readFile(new URL("../src/layouts/SiteLayout.astro", import.meta.url), "utf8");
  assert.ok(layout.includes("typeof image === \"string\""));
  assert.ok(layout.includes("sitePath(image)"));
  assert.ok(layout.includes("getImage({ src: image, width: image.width, height: image.height })"));
  assert.ok(layout.includes("new URL(`${socialImagePath}.social.png`, Astro.site)"));
  assert.ok(layout.includes("Astro.site && !import.meta.env.DEV"));
  assert.match(layout, /property="og:image:type" content="image\/png"/);
  assert.match(layout, /property="og:image:width" content="1200"/);
  assert.match(layout, /property="og:image:height" content="630"/);
  assert.match(layout, /property="og:image:alt" content=\{imageAlt\}/);
  assert.match(layout, /name="twitter:card" content="summary_large_image"/);
});
