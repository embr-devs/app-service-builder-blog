import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import { codeTheme, codeDarkTheme } from "./src/styles/code-theme.mjs";
import { normalizeBasePath } from "./src/lib/base-path.mjs";
import rehypeBasePath from "./scripts/rehype-base-path.mjs";
import rehypeExternalLinks from "./scripts/rehype-external-links.mjs";

const base = normalizeBasePath(process.env.BLOG_BASE_PATH);
const site = process.env.SITE_URL;
const siteUrl = site ? new URL(site) : undefined;
if (siteUrl && (!["http:", "https:"].includes(siteUrl.protocol)
  || siteUrl.pathname !== "/" || siteUrl.search || siteUrl.hash
  || siteUrl.username || siteUrl.password)) {
  throw new Error("SITE_URL must be an absolute HTTP(S) origin, without a path.");
}

export default defineConfig({
  site: siteUrl?.origin,
  base,
  output: "static",
  build: { format: "file" },
  integrations: [mdx()],
  vite: {
    server: {
      // Astro strips its base before requests reach Vite's proxy.
      proxy: { "/api/feature-votes": "http://127.0.0.1:4324" },
    },
  },
  markdown: {
    rehypePlugins: [[rehypeBasePath, { base }], [rehypeExternalLinks, { base, site: siteUrl?.origin }]],
    shikiConfig: { themes: { light: codeTheme, dark: codeDarkTheme }, wrap: true },
  },
});
