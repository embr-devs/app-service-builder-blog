import pg from "pg";
import { readFile } from "node:fs/promises";

let input = "";
for await (const chunk of process.stdin) input += chunk;
const config = JSON.parse(input);
const pool = new pg.Pool({
  host: config.host, database: "blog", user: "blog_admin",
  password: config.adminPassword, ssl: { rejectUnauthorized: true },
  max: 1, connectionTimeoutMillis: 10_000, statement_timeout: 10_000,
});
try {
  let connected = false;
  for (let attempt = 0; attempt < 20; attempt++) {
    try { await pool.query("SELECT 1"); connected = true; break; }
    catch (error) {
      if (!["ETIMEDOUT", "ECONNREFUSED", "28000"].includes(error.code)
        && !error.message.includes("timeout")) throw error;
      await new Promise((resolve) => setTimeout(resolve, 15_000));
    }
  }
  if (!connected) throw new Error("Database setup connection timed out.");
  await pool.query(await readFile(new URL("./schema.sql", import.meta.url), "utf8"));
  await pool.query(`CREATE ROLE blog_counter LOGIN PASSWORD ${pg.escapeLiteral(config.appPassword)}
    NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION CONNECTION LIMIT 12`);
  await pool.query(`
    REVOKE CONNECT, TEMPORARY ON DATABASE blog FROM PUBLIC;
    GRANT CONNECT ON DATABASE blog TO blog_counter;
    GRANT USAGE ON SCHEMA blog_metrics TO blog_counter;
    GRANT SELECT, INSERT, UPDATE ON blog_metrics.article_views, blog_metrics.daily_views TO blog_counter;
    GRANT SELECT, INSERT, DELETE ON blog_metrics.view_receipts TO blog_counter;
    GRANT SELECT, INSERT, UPDATE, DELETE ON blog_metrics.feature_votes TO blog_counter;
  `);
  const appPool = new pg.Pool({
    host: config.host, database: "blog", user: "blog_counter",
    password: config.appPassword, ssl: { rejectUnauthorized: true }, max: 1,
    connectionTimeoutMillis: 10_000,
  });
  try {
    await appPool.query("SELECT views FROM blog_metrics.article_views LIMIT 1");
    console.log("Restricted application role and schema verified.");
  } finally { await appPool.end(); }
} catch (error) {
  console.error("Database setup failed.", { code: error.code || "setup_error" });
  process.exitCode = 1;
} finally { await pool.end(); }
