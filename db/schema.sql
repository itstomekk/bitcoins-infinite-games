-- D1 schema for Bitcoins @ Infinite Games (ported from the Lovable / Supabase Postgres tables).
-- Column names match the old tables so the frontend reads the same fields.
-- Timestamps are ISO-8601 text in UTC ("YYYY-MM-DDTHH:MM:SS.ffffff+00:00"); booleans are 0/1.

CREATE TABLE IF NOT EXISTS email_signups (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  source TEXT DEFAULT 'bitcoin-games-roatan',
  created_at TEXT,
  name TEXT,
  points_poker INTEGER NOT NULL DEFAULT 0,
  points_pingpong INTEGER NOT NULL DEFAULT 0,
  points_speedway INTEGER NOT NULL DEFAULT 0,
  points_blockheight INTEGER NOT NULL DEFAULT 0,
  points_vibecoding INTEGER NOT NULL DEFAULT 0,
  points_dicemine INTEGER NOT NULL DEFAULT 0,
  points_perfectcircle INTEGER NOT NULL DEFAULT 0,
  points_chainduel INTEGER NOT NULL DEFAULT 0,
  points_rps INTEGER NOT NULL DEFAULT 0,
  points_sail INTEGER NOT NULL DEFAULT 0,
  points_chess INTEGER NOT NULL DEFAULT 0,
  points_openmic INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_email_signups_created ON email_signups(created_at);

CREATE TABLE IF NOT EXISTS pingpong_matches (
  id TEXT PRIMARY KEY,
  player1_name TEXT NOT NULL,
  player2_name TEXT NOT NULL,
  player1_sets INTEGER NOT NULL DEFAULT 0,
  player2_sets INTEGER NOT NULL DEFAULT 0,
  accepted INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  is_test INTEGER NOT NULL DEFAULT 0,
  game_type TEXT NOT NULL DEFAULT 'pingpong'
);
CREATE INDEX IF NOT EXISTS idx_pingpong_matches_created ON pingpong_matches(is_test, accepted, created_at);

CREATE TABLE IF NOT EXISTS pingpong_doubles_matches (
  id TEXT PRIMARY KEY,
  team1_player1 TEXT NOT NULL,
  team1_player2 TEXT NOT NULL,
  team2_player1 TEXT NOT NULL,
  team2_player2 TEXT NOT NULL,
  team1_sets INTEGER NOT NULL DEFAULT 0,
  team2_sets INTEGER NOT NULL DEFAULT 0,
  is_test INTEGER NOT NULL DEFAULT 0,
  accepted INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_pingpong_doubles_created ON pingpong_doubles_matches(is_test, accepted, created_at);

CREATE TABLE IF NOT EXISTS pingpong_finals (
  id TEXT PRIMARY KEY,
  round TEXT NOT NULL,
  match_number INTEGER NOT NULL,
  seed1 INTEGER,
  seed2 INTEGER,
  player1_name TEXT,
  player2_name TEXT,
  player1_sets INTEGER NOT NULL DEFAULT 0,
  player2_sets INTEGER NOT NULL DEFAULT 0,
  winner_name TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hackathon_projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  team_name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  track TEXT NOT NULL CHECK (track IN ('bitcoin', 'prospera', 'demo')),
  voting_locked INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hackathon_votes (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  score INTEGER NOT NULL,
  device_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  creativity_score REAL DEFAULT 5,
  utility_score REAL DEFAULT 5
);
CREATE INDEX IF NOT EXISTS idx_hackathon_votes_project ON hackathon_votes(project_id);
CREATE INDEX IF NOT EXISTS idx_hackathon_votes_device ON hackathon_votes(device_id);

-- Email infrastructure (Lovable email queue replaced by direct Resend sends from Pages Functions).
CREATE TABLE IF NOT EXISTS email_send_log (
  id TEXT PRIMARY KEY,
  message_id TEXT,
  template_name TEXT NOT NULL,
  recipient_email TEXT NOT NULL,
  status TEXT NOT NULL, -- pending, sent, skipped, suppressed, failed, bounced, complained, dlq
  error_message TEXT,
  metadata TEXT, -- JSON
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_email_send_log_created ON email_send_log(created_at);

-- Kept from the old queue setup (1 config row). Not read by the new code.
CREATE TABLE IF NOT EXISTS email_send_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  retry_after_until TEXT,
  batch_size INTEGER NOT NULL DEFAULT 10,
  send_delay_ms INTEGER NOT NULL DEFAULT 200,
  auth_email_ttl_minutes INTEGER NOT NULL DEFAULT 15,
  transactional_email_ttl_minutes INTEGER NOT NULL DEFAULT 60,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS suppressed_emails (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  reason TEXT NOT NULL CHECK (reason IN ('unsubscribe', 'bounce', 'complaint')),
  metadata TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS email_unsubscribe_tokens (
  id TEXT PRIMARY KEY,
  token TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  used_at TEXT
);

-- Per-client write limiter for public inserts (key = HMAC of the client IP, never the IP itself).
CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL
);
