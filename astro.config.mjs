import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import { codeTheme, codeDarkTheme } from "./src/styles/code-theme.mjs";

const site = process.env.SITE_URL;
const siteUrl = site ? new URL(site) : undefined;
if (siteUrl && (!["http:", "https:"].includes(siteUrl.protocol)
  || siteUrl.pathname !== "/" || siteUrl.search || siteUrl.hash
  || siteUrl.username || siteUrl.password)) {
  throw new Error("SITE_URL must be an absolute HTTP(S) origin, without a path.");
}

export default defineConfig({
  site: siteUrl?.origin,
  output: "static",
  build: { format: "file" },
  integrations: [mdx()],
  vite: {
    server: {
      proxy: { "/api/feature-votes": "http://127.0.0.1:4324" },
    },
  },
  markdown: {
    shikiConfig: { themes: { light: codeTheme, dark: codeDarkTheme }, wrap: true },
  },
});
