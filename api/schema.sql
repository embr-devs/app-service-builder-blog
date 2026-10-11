BEGIN;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
CREATE SCHEMA IF NOT EXISTS blog_metrics;
CREATE TABLE IF NOT EXISTS blog_metrics.article_views (
  slug text PRIMARY KEY,
  views bigint NOT NULL CHECK (views >= 0)
);
CREATE TABLE IF NOT EXISTS blog_metrics.daily_views (
  slug text NOT NULL,
  day date NOT NULL,
  views bigint NOT NULL CHECK (views >= 0),
  PRIMARY KEY (slug, day)
);
CREATE TABLE IF NOT EXISTS blog_metrics.view_receipts (
  slug text NOT NULL,
  day date NOT NULL,
  session_hash text NOT NULL CHECK (length(session_hash) = 64),
  PRIMARY KEY (slug, day, session_hash)
);
CREATE INDEX IF NOT EXISTS view_receipts_day ON blog_metrics.view_receipts (day);
CREATE TABLE IF NOT EXISTS blog_metrics.feature_votes (
  issue_number integer NOT NULL CHECK (issue_number > 0),
  voter_hash text NOT NULL CHECK (voter_hash ~ '^[0-9a-f]{64}$'),
  direction smallint NOT NULL CHECK (direction IN (-1, 1)),
  PRIMARY KEY (issue_number, voter_hash)
);
COMMIT;
