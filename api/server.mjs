import { readFile } from "node:fs/promises";
import { publishedPostSlugs } from "./published-posts.mjs";
import { createPool, createViewStore } from "./database.mjs";
import { createApp } from "./app.mjs";
import { createEngagementStore } from "./engagement.mjs";
import { createFeatureRequestStore } from "./feature-requests.mjs";
import { createVoteStore } from "./voting.mjs";

const local = process.env.BLOG_LOCAL_API === "1";
if (local && (!["localhost", "127.0.0.1"].includes(process.env.PGHOST) ||
  !["localhost", "127.0.0.1"].includes(new URL(process.env.SITE_URL).hostname))) {
  throw new Error("Local API requires loopback database and site origins.");
}
const pool = createPool();
pool.on("error", (error) => console.error("Idle database connection failed.", { code: error.code || "database_error" }));
const store = createViewStore(pool);
await store.health();
const slugs = local ? publishedPostSlugs(JSON.parse(await readFile(new URL("../dist/search-index.json", import.meta.url), "utf8"))) :
  JSON.parse(await readFile(new URL("./published-posts.json", import.meta.url), "utf8"));
const origin = new URL(process.env.SITE_URL).origin;
const config = JSON.parse(await readFile(new URL(local ? "../src/config/comments.json" : "./comments-config.json", import.meta.url), "utf8"));
const engagement = createEngagementStore({ config, slugs });
const roadmapSlugs = local ? [] : JSON.parse(await readFile(new URL("./published-roadmap.json", import.meta.url), "utf8"));
const roadmapEngagement = createEngagementStore({ config, slugs: roadmapSlugs, pathPrefix: "/roadmap" });
const featureRequestStore = createFeatureRequestStore();
const voteStore = createVoteStore(pool);
await voteStore.health();
const app = createApp({ store, slugs, origin, engagement, roadmapSlugs, roadmapEngagement, featureRequestStore, voteStore });
const port = Number(process.env.PORT || 8080);
app.listen(port, local ? "127.0.0.1" : "0.0.0.0", () => console.log(`Blog API listening on ${port}.`));
let cleaning = false;
const cleanup = async () => {
  if (cleaning) return;
  cleaning = true;
  try { await store.cleanup(); }
  catch (error) { console.error("View receipt cleanup failed.", { code: error.code || "database_error" }); }
  finally { cleaning = false; }
};
await cleanup();
const timer = setInterval(cleanup, 60 * 60 * 1000);
timer.unref();
for (const signal of ["SIGTERM", "SIGINT"]) process.once(signal, () => {
  clearInterval(timer);
  app.close(() => pool.end().catch((error) => {
    console.error("Database shutdown failed.", { code: error.code || "database_error" });
    process.exitCode = 1;
  }));
});
