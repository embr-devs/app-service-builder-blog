import { createHash } from "node:crypto";

export const voterPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const voterHash = (voter) => createHash("sha256").update(voter.toLowerCase()).digest("hex");
const count = value => {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 0) throw new Error("Invalid voting count.");
  return parsed;
};
const readVotes = async (executor, numbers, hash) => {
  const result = await executor.query(`
    SELECT requested.number,
      count(*) FILTER (WHERE v.direction = 1) AS upvotes,
      count(*) FILTER (WHERE v.direction = -1) AS downvotes,
      coalesce(max(v.direction) FILTER (WHERE v.voter_hash = $2), 0) AS vote
    FROM unnest($1::int[]) AS requested(number)
    LEFT JOIN blog_metrics.feature_votes v ON v.issue_number = requested.number
    GROUP BY requested.number ORDER BY requested.number`, [numbers, hash]);
  return result.rows.map(row => {
    const vote = Number(row.vote);
    if (![-1, 0, 1].includes(vote)) throw new Error("Invalid stored vote.");
    return { number: row.number, upvotes: count(row.upvotes), downvotes: count(row.downvotes), vote };
  });
};

export function createVoteStore(pool) {
  return {
    async health() { await pool.query("SELECT issue_number FROM blog_metrics.feature_votes LIMIT 0"); },
    async read(numbers, voter) {
      if (!Array.isArray(numbers) || numbers.length > 1000 || numbers.some(number =>
        !Number.isInteger(number) || number < 1 || number > 2147483647) ||
        (voter && !voterPattern.test(voter))) throw new Error("Invalid vote lookup.");
      return readVotes(pool, numbers, voter ? voterHash(voter) : null);
    },
    async set(number, voter, direction) {
      if (!Number.isInteger(number) || number < 1 || number > 2147483647 ||
        !voterPattern.test(voter) || ![-1, 0, 1].includes(direction)) throw new Error("Invalid vote.");
      const hash = voterHash(voter);
      const client = await pool.connect();
      let broken = false;
      try {
        await client.query("BEGIN");
        await client.query("SELECT pg_advisory_xact_lock(173214, $1)", [number]);
        if (direction === 0) {
          await client.query("DELETE FROM blog_metrics.feature_votes WHERE issue_number = $1 AND voter_hash = $2", [number, hash]);
        } else {
          await client.query(`
            INSERT INTO blog_metrics.feature_votes (issue_number, voter_hash, direction)
            VALUES ($1, $2, $3)
            ON CONFLICT (issue_number, voter_hash) DO UPDATE
            SET direction = EXCLUDED.direction`, [number, hash, direction]);
        }
        const [result] = await readVotes(client, [number], hash);
        await client.query("COMMIT");
        return result;
      } catch (error) {
        try { await client.query("ROLLBACK"); }
        catch (rollbackError) {
          broken = true;
          console.error("Vote transaction rollback failed.", { code: rollbackError.code || "database_error" });
        }
        throw error;
      } finally { client.release(broken); }
    },
  };
}
