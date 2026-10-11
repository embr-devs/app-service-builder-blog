import { createPool } from "./database.mjs";
import { readFile } from "node:fs/promises";

const pool = createPool();
try {
  await pool.query(await readFile(new URL("./schema.sql", import.meta.url), "utf8"));
  await pool.query(`
    GRANT SELECT, INSERT, UPDATE, DELETE ON blog_metrics.feature_votes TO blog_counter
  `);
  console.log("Feature voting schema and blog_counter permissions applied.");
} catch (error) {
  console.error("Feature voting migration failed.", { code: error.code || "migration_error" });
  process.exitCode = 1;
} finally { await pool.end(); }
