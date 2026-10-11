import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import pg from "pg";
import { createApp } from "../app.mjs";
import { createPool } from "../database.mjs";
import { createVoteStore, voterHash } from "../voting.mjs";
import { applyTestSchema, lockDatabaseFixture } from "./schema-fixture.mjs";

test("vote endpoints validate identity, origin, methods, payload, eligibility and limits", async t => {
  const writes = [];
  const request = { number: 2, state: "open", status: "Needs triage" };
  const voteStore = {
    health: async () => {},
    read: async numbers => numbers.map(number => ({ number, upvotes: 0, downvotes: 0, vote: 0 })),
    set: async (number, voter, vote) => { writes.push({ number, voter, vote }); return { number, upvotes: 1, downvotes: 0, vote }; },
  };
  const server = createApp({ store: { health: async () => {} }, voteStore,
    featureRequestStore: { read: async () => ({ requests: [request] }) },
    slugs: ["article"], origin: "https://blog.example", maxRequests: 200 });
  server.listen(0, "127.0.0.1"); await once(server, "listening");
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const voter = randomUUID();
  const post = (body = { vote: 1 }, headers = {}, number = 2) => fetch(`${base}/api/feature-votes/${number}`, {
    method: "POST", headers: { Origin: "https://blog.example", "Content-Type": "application/json", "X-Blog-Voter": voter, ...headers },
    body: JSON.stringify(body),
  });
  assert.deepEqual(await (await fetch(`${base}/api/feature-votes?issues=2,2,3`)).json(),
    { votes: [{ number: 2, upvotes: 0, downvotes: 0, vote: 0 }, { number: 3, upvotes: 0, downvotes: 0, vote: 0 }] });
  assert.equal((await fetch(`${base}/api/feature-votes?issues=2`, { headers: { "X-Blog-Voter": "bad" } })).status, 400);
  for (const query of ["", "?issues=-1", "?issues=0", "?issues=2&issues=3", "?issues=2147483648", "?issues=1,no"]) {
    assert.equal((await fetch(`${base}/api/feature-votes${query}`)).status, 400);
  }
  assert.equal((await fetch(`${base}/api/feature-votes/2`)).status, 405);
  assert.equal((await post({}, { Origin: "https://evil.example" })).status, 403);
  assert.equal((await post({}, { "Sec-Fetch-Site": "cross-site" })).status, 403);
  assert.equal((await post({}, { "Content-Type": "text/plain" })).status, 415);
  assert.equal((await post({ vote: "1" })).status, 400);
  assert.equal((await post({ vote: 1, extra: 2 })).status, 400);
  assert.equal((await post({ vote: 1 }, { "X-Blog-Voter": "bad" })).status, 400);
  assert.equal((await post({ vote: "x".repeat(300) })).status, 413);
  assert.equal((await post({ vote: 1 }, {}, 3)).status, 404);
  request.state = "closed";
  assert.equal((await post()).status, 409);
  assert.equal((await post({ vote: 0 })).status, 200, "Existing votes can be removed when closed.");
  request.state = "open"; request.status = "Duplicate";
  assert.equal((await post()).status, 409);
  request.status = "Open";
  assert.equal((await post()).status, 200);
  assert.equal(writes.length, 2);
  const rateVoter = randomUUID();
  for (let i = 0; i < 30; i++) assert.equal((await post({ vote: 1 }, { "X-Blog-Voter": rateVoter })).status, 200);
  assert.equal((await post({ vote: 1 }, { "X-Blog-Voter": rateVoter })).status, 429);
  voteStore.read = async () => { throw Error("private database details"); };
  const failed = await fetch(`${base}/api/feature-votes?issues=2`);
  assert.equal(failed.status, 503);
  assert.deepEqual(await failed.json(), { error: "voting_unavailable" });
});

test("real PostgreSQL votes are persistent, idempotent, switchable, concurrent and least-privilege", {
  skip: !process.env.PGHOST ? "Set PGHOST for an isolated voting integration database." : false,
}, async () => {
  assert.ok(["127.0.0.1", "localhost"].includes(process.env.PGHOST));
  assert.equal(process.env.PGDATABASE, "blog_api_test");
  const admin = new pg.Pool({
    host: process.env.PGHOST, port: Number(process.env.PGPORT || 5432), database: process.env.PGDATABASE,
    user: process.env.PGUSER, password: process.env.PGPASSWORD,
  });
  let pool;
  const releaseFixture = await lockDatabaseFixture(admin);
  try {
    await applyTestSchema(admin);
    await admin.query("DELETE FROM blog_metrics.feature_votes WHERE issue_number IN (2000001,2000002)");
    const password = randomUUID();
    await admin.query(`CREATE ROLE blog_voter_test LOGIN PASSWORD ${pg.escapeLiteral(password)}`);
    await admin.query(`
      GRANT USAGE ON SCHEMA blog_metrics TO blog_voter_test;
      GRANT SELECT, INSERT, UPDATE, DELETE ON blog_metrics.feature_votes TO blog_voter_test;
    `);
    pool = createPool({ ...process.env, PGUSER: "blog_voter_test", PGPASSWORD: password });
    const votes = createVoteStore(pool);
    await votes.health();
    const voter = randomUUID();
    assert.deepEqual(await votes.read([2000001], voter), [{ number: 2000001, upvotes: 0, downvotes: 0, vote: 0 }]);
    const repeated = await Promise.all(Array.from({ length: 20 }, () => votes.set(2000001, voter, 1)));
    assert.ok(repeated.every(value => value.upvotes === 1 && value.vote === 1));
    assert.deepEqual(await votes.set(2000001, voter, -1), { number: 2000001, upvotes: 0, downvotes: 1, vote: -1 });
    assert.deepEqual(await votes.set(2000001, voter, 0), { number: 2000001, upvotes: 0, downvotes: 0, vote: 0 });
    await Promise.all(Array.from({ length: 24 }, (_, i) => votes.set(2000001, randomUUID(), i % 2 ? -1 : 1)));
    assert.deepEqual(await votes.read([2000001]), [{ number: 2000001, upvotes: 12, downvotes: 12, vote: 0 }]);
    await votes.set(2000002, voter, 1);
    assert.deepEqual(await createVoteStore(pool).read([2000002], voter.toUpperCase()),
      [{ number: 2000002, upvotes: 1, downvotes: 0, vote: 1 }]);
    assert.equal((await admin.query("SELECT voter_hash FROM blog_metrics.feature_votes WHERE issue_number=2000002")).rows[0].voter_hash, voterHash(voter));
    await assert.rejects(votes.set(2000002, voter, 2));
    await assert.rejects(votes.set(0, voter, 1));
    await assert.rejects(votes.set(2000002, "invalid", 1));
    await assert.rejects(pool.query("CREATE TABLE public.forbidden_votes (id int)"), error => error.code === "42501");
    await assert.rejects(pool.query("DELETE FROM blog_metrics.article_views"), error => error.code === "42501");
    await assert.rejects(pool.query("INSERT INTO blog_metrics.feature_votes VALUES (2000002, $1, 4)", ["c".repeat(64)]), error => error.code === "23514");
    assert.equal((await votes.read([2000002], voter))[0].vote, 1);
  } finally {
    if (pool) await pool.end();
    try {
      await admin.query("DROP OWNED BY blog_voter_test");
      await admin.query("DROP ROLE blog_voter_test");
    } finally { await releaseFixture(); await admin.end(); }
  }
});
