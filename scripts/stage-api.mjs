import { cp, readdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { stageBuilderOutput } from "./stage-builder.mjs";
import { withoutBasePath } from "../src/lib/base-path.mjs";

const output = await stageBuilderOutput();
const slugs = (await readdir(resolve(output, "posts")))
  .filter((name) => name.endsWith(".html"))
  .map((name) => name.slice(0, -5)).sort();
if (!slugs.length) throw new Error("No published articles found.");
const api = resolve(output, "../api");
await cp("api", api, {
  recursive: true,
  filter: (source) => !source.split(/[\\/]/).some((segment) =>
    ["node_modules", "tests", "published-posts.json", "published-roadmap.json", "setup.mjs", "schema.sql", "migrate-votes.mjs"].includes(segment)),
});
await writeFile(resolve(api, "published-posts.json"), JSON.stringify(slugs) + "\n");
const searchEntries = JSON.parse(await readFile(resolve(output, "search-index.json"), "utf8"));
if (!Array.isArray(searchEntries)) throw new Error("Missing published search entries.");
const roadmapSlugs = searchEntries.filter((entry) => entry.kind === "Roadmap").map((entry) => {
  const path = typeof entry.url === "string" ? withoutBasePath(entry.url, process.env.BLOG_BASE_PATH) : undefined;
  const match = path !== undefined
    && /^\/roadmap\.html\?item=([a-z0-9]+(?:-[a-z0-9]+)*)#feature-\1$/.exec(path);
  if (!match || match[1] === "completed") throw new Error("Invalid published roadmap panel URL.");
  return match[1];
}).sort();
if (new Set(roadmapSlugs).size !== roadmapSlugs.length) throw new Error("Duplicate published roadmap IDs.");
await writeFile(resolve(api, "published-roadmap.json"), JSON.stringify(roadmapSlugs) + "\n");
await cp("src/config/comments.json", resolve(api, "comments-config.json"));
const result = spawnSync("npm", ["ci", "--omit=dev", "--prefix", api], {
  stdio: "inherit",
  env: Object.fromEntries(Object.entries(process.env).filter(([name]) =>
    !name.startsWith("PG") && name !== "DATABASE_URL")),
});
if (result.error) throw result.error;
if (result.status !== 0) throw new Error("API dependency staging failed.");
const metadata = JSON.parse(await readFile(resolve(api, "package.json"), "utf8"));
if (!metadata.dependencies.pg) throw new Error("Missing staged PostgreSQL client.");
console.log(`Builder API staged with ${slugs.length} published slugs at ${api}`);
