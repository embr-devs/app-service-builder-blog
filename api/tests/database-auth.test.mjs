import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import { createPool } from "../database.mjs";

const database = { PGHOST: "test.postgres.database.azure.com", PGDATABASE: "blog", PGUSER: "blog_counter_mi" };

test("password mode stays backward-compatible and unknown/empty modes fail closed", async () => {
  const password = randomUUID();
  for (const mode of [undefined, "password"]) {
    const pool = createPool({ ...database, PGPASSWORD: password, ...(mode ? { PG_AUTH_MODE: mode } : {}) });
    assert.equal(pool.options.password, password);
    assert.equal(pool.options.ssl.rejectUnauthorized, true);
    assert.equal(pool.options.connectionTimeoutMillis, 3_000);
    await pool.end();
  }
  assert.throws(() => createPool(database), /PGPASSWORD/);
  for (const mode of ["", "auto", "default", "entra"]) {
    assert.throws(() => createPool({ ...database, PG_AUTH_MODE: mode, PGPASSWORD: password }), /PG_AUTH_MODE/);
  }
});

test("managed identity requests the PostgreSQL scope per new connection without password fallback", async () => {
  const requests = [];
  let current = "first-test-token";
  const pool = createPool({ ...database, PG_AUTH_MODE: "managed-identity", PGPASSWORD: "unused-legacy-password" }, {
    credential: { getToken: async (scope, options) => {
      requests.push({ scope, options });
      return { token: current, expiresOnTimestamp: Date.now() + 3_600_000 };
    } },
  });
  try {
    assert.equal(pool.options.ssl.rejectUnauthorized, true);
    assert.equal(pool.options.max, 3);
    assert.equal(pool.options.connectionTimeoutMillis, 10_000);
    assert.equal(await pool.options.password(), "first-test-token");
    current = "renewed-test-token";
    assert.equal(await pool.options.password(), "renewed-test-token");
    assert.equal(requests.length, 2);
    assert.ok(requests.every(request => request.scope === "https://ossrdbms-aad.database.windows.net/.default"
      && request.options.abortSignal instanceof AbortSignal));
    const client = new pool.Client(pool.options);
    assert.equal(client.password, pool.options.password);
  } finally { await pool.end(); }
});

test("missing, expired, malformed and failed identity tokens never fall back to passwords", async () => {
  for (const value of [null, { token: "", expiresOnTimestamp: Date.now() + 3_600_000 },
    { token: "expired", expiresOnTimestamp: Date.now() - 1 },
    { token: "near-expiry", expiresOnTimestamp: Date.now() + 30_000 },
    { token: "invalid-expiry", expiresOnTimestamp: NaN }]) {
    const pool = createPool({ ...database, PG_AUTH_MODE: "managed-identity", PGPASSWORD: "never-use-this" }, {
      credential: { getToken: async () => value },
    });
    try { await assert.rejects(pool.options.password(), error => error.code === "identity_token_unavailable"); }
    finally { await pool.end(); }
  }
  const failure = Object.assign(new Error("Identity endpoint unavailable."), { code: "credential_unavailable" });
  const pool = createPool({ ...database, PG_AUTH_MODE: "managed-identity", PGPASSWORD: "never-use-this" }, {
    credential: { getToken: async () => { throw failure; } },
  });
  try { await assert.rejects(pool.options.password(), error => error === failure); }
  finally { await pool.end(); }
  assert.throws(() => createPool({ ...database, PGHOST: "localhost", PG_AUTH_MODE: "managed-identity" }), /verified TLS/);
});

test("the real SDK selects system identity and refreshes an expired cached token", async t => {
  const requests = [];
  const endpoint = createServer((req, res) => {
    requests.push({ path: req.url, header: req.headers["x-identity-header"] });
    const expires = Date.now() + (requests.length === 1 ? 3_600_000 : 10_800_000);
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ access_token: `sdk-test-token-${requests.length}`,
      expires_on: String(Math.floor(expires / 1000)), token_type: "Bearer",
      resource: "https://ossrdbms-aad.database.windows.net" }));
  });
  endpoint.listen(0, "127.0.0.1");
  await once(endpoint, "listening");
  t.after(() => new Promise(resolve => endpoint.close(resolve)));
  const child = spawn(process.execPath, ["--input-type=module", "-e", `
    import { createPool } from ${JSON.stringify(new URL("../database.mjs", import.meta.url).href)};
    const OriginalDate = Date;
    let offset = 0;
    globalThis.Date = class extends OriginalDate {
      constructor(...args) { super(...(args.length ? args : [OriginalDate.now() + offset])); }
      static now() { return OriginalDate.now() + offset; }
    };
    const pool = createPool(${JSON.stringify({ ...database, PG_AUTH_MODE: "managed-identity" })});
    try {
      const first = await pool.options.password();
      offset = 7_200_000;
      const second = await pool.options.password();
      console.log(JSON.stringify({ first, second }));
    } finally { await pool.end(); }
  `], { env: { PATH: process.env.PATH,
    IDENTITY_ENDPOINT: `http://127.0.0.1:${endpoint.address().port}/msi/token`,
    IDENTITY_HEADER: "local-test-header", AZURE_CLIENT_ID: randomUUID() },
    stdio: ["ignore", "pipe", "pipe"] });
  let stdout = "";
  let stderr = "";
  child.stdout.on("data", chunk => { stdout += chunk; });
  child.stderr.on("data", chunk => { stderr += chunk; });
  const [code] = await once(child, "exit");
  assert.equal(code, 0, stderr);
  assert.deepEqual(JSON.parse(stdout), { first: "sdk-test-token-1", second: "sdk-test-token-2" });
  assert.equal(requests.length, 2);
  for (const request of requests) {
    const url = new URL(request.path, "http://local.test");
    assert.equal(url.searchParams.get("resource"), "https://ossrdbms-aad.database.windows.net");
    assert.equal(url.searchParams.get("client_id"), null);
    assert.equal(request.header, "local-test-header");
  }
});
