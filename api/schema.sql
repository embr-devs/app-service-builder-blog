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
COMMIT;
