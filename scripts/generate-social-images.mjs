import { readdir, readFile, mkdir } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { withoutBasePath } from "../src/lib/base-path.mjs";

export async function generateSocialImages(root = "dist", base = process.env.BLOG_BASE_PATH) {
  const directory = resolve(root);
  const images = new Set();
  async function scan(path) {
    for (const entry of await readdir(path, { withFileTypes: true })) {
      const file = resolve(path, entry.name);
      if (entry.isDirectory()) await scan(file);
      else if (entry.name.endsWith(".html")) {
        const html = await readFile(file, "utf8");
        const source = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
        if (!source) continue;
        const url = new URL(source.replaceAll("&amp;", "&"));
        const pathname = withoutBasePath(decodeURIComponent(url.pathname), base);
        if (!pathname?.endsWith(".social.png")) throw new Error(`Invalid social image URL in ${file}.`);
        const output = resolve(directory, `.${pathname}`);
        const rel = relative(directory, output);
        if (rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
          throw new Error("Social image escaped the build output.");
        }
        images.add(output);
      }
    }
  }
  await scan(directory);
  for (const output of images) {
    const source = output.slice(0, -".social.png".length);
    await mkdir(dirname(output), { recursive: true });
    const branded = relative(directory, source).startsWith(`assets${sep}brand${sep}`);
    const image = sharp(source);
    if (branded) {
      image.resize(1000, 430, { fit: "contain", background: "#ffffff" })
        .extend({ top: 100, bottom: 100, left: 100, right: 100, background: "#ffffff" });
    } else {
      image.resize(1200, 630, { fit: "cover", position: "centre" });
    }
    await image.flatten({ background: "#ffffff" }).png().toFile(output);
  }
  console.log(`Generated ${images.size} local PNG social previews.`);
  return images.size;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await generateSocialImages();
}
