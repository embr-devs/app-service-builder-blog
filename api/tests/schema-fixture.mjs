import { readFile } from "node:fs/promises";

export async function applyTestSchema(pool) {
  await pool.query(await readFile(new URL("../schema.sql", import.meta.url), "utf8"));
}

export async function lockDatabaseFixture(pool) {
  const client = await pool.connect();
  try {
    await client.query("SELECT pg_advisory_lock(173213, 0)");
  } catch (error) {
    client.release(true);
    throw error;
  }
  return async () => {
    try { await client.query("SELECT pg_advisory_unlock(173213, 0)"); }
    finally { client.release(); }
  };
}
