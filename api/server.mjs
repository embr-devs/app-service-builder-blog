import { readFile } from "node:fs/promises";
import { createPool, createViewStore } from "./database.mjs";
import { createApp } from "./app.mjs";
import { createEngagementStore } from "./engagement.mjs";

const pool = createPool();
pool.on("error", (error) => console.error("Idle database connection failed.", { code: error.code || "database_error" }));
const store = createViewStore(pool);
await store.health();
const slugs = JSON.parse(await readFile(new URL("./published-posts.json", import.meta.url), "utf8"));
const origin = new URL(process.env.SITE_URL).origin;
const config = JSON.parse(await readFile(new URL("./comments-config.json", import.meta.url), "utf8"));
const engagement = createEngagementStore({ config, slugs });
const roadmapSlugs = JSON.parse(await readFile(new URL("./published-roadmap.json", import.meta.url), "utf8"));
const roadmapEngagement = createEngagementStore({ config, slugs: roadmapSlugs, pathPrefix: "/roadmap" });
const app = createApp({ store, slugs, origin, engagement, roadmapSlugs, roadmapEngagement });
const port = Number(process.env.PORT || 8080);
app.listen(port, "0.0.0.0", () => console.log(`Blog API listening on ${port}.`));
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
