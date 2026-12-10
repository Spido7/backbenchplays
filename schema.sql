CREATE TABLE IF NOT EXISTS players (
  player_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  avatar INTEGER DEFAULT 0,
  total_wins INTEGER DEFAULT 0,
  total_matches INTEGER DEFAULT 0,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS weekly_ranked (
  week_key TEXT NOT NULL,
  player_id TEXT NOT NULL,
  name TEXT NOT NULL,
  avatar INTEGER DEFAULT 0,
  rp INTEGER DEFAULT 0,
  wins INTEGER DEFAULT 0,
  matches INTEGER DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (week_key, player_id)
);

CREATE INDEX IF NOT EXISTS idx_weekly_rank ON weekly_ranked (week_key, rp DESC, wins DESC);
CREATE INDEX IF NOT EXISTS idx_total_wins ON players (total_wins DESC);

