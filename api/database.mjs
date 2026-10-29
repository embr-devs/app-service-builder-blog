import pg from "pg";
import { createHash } from "node:crypto";
import { ManagedIdentityCredential } from "@azure/identity";

export function createPool(env = process.env, { credential } = {}) {
  for (const name of ["PGHOST", "PGDATABASE", "PGUSER"]) {
    if (!env[name]) throw new Error(`Missing database setting: ${name}`);
  }
  const authMode = env.PG_AUTH_MODE ?? "password";
  if (!["password", "managed-identity"].includes(authMode)) {
    throw new Error("PG_AUTH_MODE must be password or managed-identity.");
  }
  if (authMode === "password" && !env.PGPASSWORD) throw new Error("Missing database setting: PGPASSWORD");
  const local = ["127.0.0.1", "::1", "localhost"].includes(env.PGHOST);
  if (authMode === "managed-identity" && local) {
    throw new Error("Managed identity requires a remote PostgreSQL server with verified TLS.");
  }
  let password = env.PGPASSWORD;
  if (authMode === "managed-identity") {
    const identity = credential ?? new ManagedIdentityCredential({ retryOptions: { maxRetries: 0 } });
    password = async () => {
      const token = await identity.getToken("https://ossrdbms-aad.database.windows.net/.default", {
        abortSignal: AbortSignal.timeout(5_000),
      });
      if (!token?.token || !Number.isFinite(token.expiresOnTimestamp)
        || token.expiresOnTimestamp <= Date.now() + 60_000) {
        throw Object.assign(new Error("Managed identity returned no usable PostgreSQL token."), { code: "identity_token_unavailable" });
      }
      return token.token;
    };
  }
  return new pg.Pool({
    host: env.PGHOST,
    port: Number(env.PGPORT || 5432),
    database: env.PGDATABASE,
    user: env.PGUSER,
    password,
    ssl: local ? false : { rejectUnauthorized: true },
    max: 3,
    connectionTimeoutMillis: authMode === "managed-identity" ? 10_000 : 3_000,
    idleTimeoutMillis: 30_000,
    statement_timeout: 3_000,
    query_timeout: 4_000,
    application_name: "builder-blog-counter",
  });
}

const parseCount = (value) => {
  const count = Number(value ?? 0);
  if (!Number.isSafeInteger(count) || count < 0) throw new Error("Invalid database count.");
  return count;
};

export function createViewStore(pool) {
  return {
    async health() { await pool.query("SELECT 1"); },
    async read(slug) {
      const result = await pool.query("SELECT views FROM blog_metrics.article_views WHERE slug = $1", [slug]);
      return parseCount(result.rows[0]?.views);
    },
    async record(slug, session) {
      const hash = createHash("sha256").update(session).digest("hex");
      const client = await pool.connect();
      let broken = false;
      try {
        await client.query("BEGIN");
        const inserted = await client.query(`
          INSERT INTO blog_metrics.view_receipts (slug, day, session_hash)
          VALUES ($1, (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')::date, $2)
          ON CONFLICT DO NOTHING RETURNING slug`, [slug, hash]);
        if (inserted.rowCount) {
          await client.query(`
            INSERT INTO blog_metrics.article_views (slug, views) VALUES ($1, 1)
            ON CONFLICT (slug) DO UPDATE SET views = blog_metrics.article_views.views + 1`, [slug]);
          await client.query(`
            INSERT INTO blog_metrics.daily_views (slug, day, views)
            VALUES ($1, (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')::date, 1)
            ON CONFLICT (slug, day) DO UPDATE SET views = blog_metrics.daily_views.views + 1`, [slug]);
        }
        const result = await client.query("SELECT views FROM blog_metrics.article_views WHERE slug = $1", [slug]);
        await client.query("COMMIT");
        return { views: parseCount(result.rows[0]?.views), counted: inserted.rowCount === 1 };
      } catch (error) {
        try { await client.query("ROLLBACK"); }
        catch (rollbackError) {
          console.error("View transaction rollback failed.", { code: rollbackError.code || "database_error" });
          broken = true;
        }
        throw error;
      } finally {
        client.release(broken);
      }
    },
    async cleanup() {
      await pool.query(`
        DELETE FROM blog_metrics.view_receipts WHERE ctid IN (
          SELECT ctid FROM blog_metrics.view_receipts
          WHERE day < (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')::date - 2
          LIMIT 10000
        )`);
    },
  };
}
