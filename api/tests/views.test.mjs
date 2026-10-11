import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import pg from "pg";
import { createApp } from "../app.mjs";
import { createPool, createViewStore } from "../database.mjs";
import { applyTestSchema, lockDatabaseFixture } from "./schema-fixture.mjs";

test("HTTP API validates published articles, origin, bodies, limits, and failures", async (t) => {
  const store = { health: async () => {}, read: async () => 7, record: async () => ({ views: 8, counted: true }) };
  let time = 0;
  const server = createApp({ store, slugs: ["test-article"], origin: "https://blog.example", now: () => time, maxRequests: 12 });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (body = { session: randomUUID() }, headers = {}) => fetch(`${base}/api/views/test-article`, {
    method: "POST", headers: { Origin: "https://blog.example", "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  assert.equal((await fetch(`${base}/api/health`)).status, 200);
  assert.deepEqual(await (await fetch(`${base}/api/views/test-article`)).json(), { views: 7 });
  assert.deepEqual(await (await post()).json(), { views: 8, counted: true });
  assert.equal((await fetch(`${base}/api/views/draft`)).status, 404);
  assert.equal((await fetch(`${base}/api/views/../secret`)).status, 404);
  assert.equal((await post({}, { Origin: "https://evil.example" })).status, 403);
  assert.equal((await post({}, { "Content-Type": "text/plain" })).status, 415);
  assert.equal((await post({ session: "invalid" })).status, 400);
  assert.equal((await post({ session: randomUUID(), extra: true })).status, 400);
  assert.equal((await post({ session: "x".repeat(300) })).status, 413);
  assert.equal((await fetch(`${base}/api/views/test-article`, { method: "DELETE" })).status, 405);
  store.read = async () => { throw Object.assign(new Error("private-detail"), { code: "08006" }); };
  assert.deepEqual(await (await fetch(`${base}/api/views/test-article`)).json(), { error: "counter_unavailable" });
  for (let i = 0; i < 4; i++) await fetch(`${base}/api/views/test-article`);
  const limited = await fetch(`${base}/api/views/test-article`);
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("retry-after"), "60");
  time = 60_001;
  store.read = async () => 7;
  assert.equal((await fetch(`${base}/api/views/test-article`)).status, 200);
});

test("cloud database connections require credentials and verified TLS", () => {
  assert.throws(() => createPool({}), /Missing database setting/);
  const pool = createPool({ PGHOST: "test.postgres.database.azure.com", PGDATABASE: "blog", PGUSER: "counter", PGPASSWORD: randomUUID() });
  assert.equal(pool.options.ssl.rejectUnauthorized, true);
  assert.equal(pool.options.max, 3);
  pool.end();
});

test("real PostgreSQL transactions, concurrent deduplication, retention, and least privilege", {
  skip: !process.env.PGHOST ? "Set PGHOST for isolated integration database." : false,
}, async () => {
  assert.ok(["localhost", "127.0.0.1"].includes(process.env.PGHOST), "Integration tests require an isolated local server.");
  assert.equal(process.env.PGDATABASE, "blog_api_test", "Integration tests only operate on blog_api_test.");
  const admin = new pg.Pool({
    host: process.env.PGHOST, port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE,
    user: process.env.PGUSER, password: process.env.PGPASSWORD, max: 2,
  });
  const password = randomUUID();
  const releaseFixture = await lockDatabaseFixture(admin);
  let pool;
  try {
    await applyTestSchema(admin);
    await admin.query("TRUNCATE blog_metrics.article_views, blog_metrics.daily_views, blog_metrics.view_receipts");
    await admin.query(`CREATE ROLE blog_counter_test LOGIN PASSWORD ${pg.escapeLiteral(password)}`);
    await admin.query(`
      GRANT USAGE ON SCHEMA blog_metrics TO blog_counter_test;
      GRANT SELECT, INSERT, UPDATE ON blog_metrics.article_views, blog_metrics.daily_views TO blog_counter_test;
      GRANT SELECT, INSERT, DELETE ON blog_metrics.view_receipts TO blog_counter_test;
    `);
    pool = createPool({ ...process.env, PGUSER: "blog_counter_test", PGPASSWORD: password });
    const store = createViewStore(pool);
    await store.health();
    assert.equal(await store.read("article"), 0);
    const session = randomUUID();
    const replay = await Promise.all(Array.from({ length: 20 }, () => store.record("article", session)));
    assert.equal(replay.filter((r) => r.counted).length, 1);
    assert.equal(await store.read("article"), 1);
    await Promise.all(Array.from({ length: 30 }, () => store.record("article", randomUUID())));
    assert.equal(await store.read("article"), 31);
    assert.equal(Number((await admin.query("SELECT views FROM blog_metrics.daily_views WHERE slug='article'")).rows[0].views), 31);
    await assert.rejects(pool.query("CREATE TABLE public.forbidden (x int)"), (error) => error.code === "42501");
    await assert.rejects(pool.query("DELETE FROM blog_metrics.article_views"), (error) => error.code === "42501");
    await admin.query("INSERT INTO blog_metrics.article_views VALUES ('overflow', 9223372036854775807)");
    await assert.rejects(store.record("overflow", randomUUID()), (error) => error.code === "22003");
    assert.equal(Number((await admin.query("SELECT count(*) FROM blog_metrics.view_receipts WHERE slug='overflow'")).rows[0].count), 0);
    await admin.query(`INSERT INTO blog_metrics.view_receipts VALUES
      ('article', CURRENT_DATE - 4, $1), ('article', CURRENT_DATE - 1, $2)`, ["a".repeat(64), "b".repeat(64)]);
    await store.cleanup();
    assert.equal(Number((await admin.query("SELECT count(*) FROM blog_metrics.view_receipts WHERE day < CURRENT_DATE - 2")).rows[0].count), 0);
    assert.equal(Number((await admin.query("SELECT count(*) FROM blog_metrics.view_receipts WHERE day = CURRENT_DATE - 1")).rows[0].count), 1);
    assert.equal(await store.read("article"), 31);
  } finally {
    if (pool) await pool.end();
    try {
      await admin.query("DROP OWNED BY blog_counter_test");
      await admin.query("DROP ROLE blog_counter_test");
    } finally { await releaseFixture(); await admin.end(); }
  }
});
