CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('system_admin', 'audio_trainer')),
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS audio_entries (
  key TEXT PRIMARY KEY,
  lang TEXT NOT NULL,
  id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('word', 'sentence')),
  text TEXT NOT NULL,
  file TEXT NOT NULL,
  mime TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  selected_submission_id TEXT
);
CREATE INDEX IF NOT EXISTS idx_audio_entries_lang ON audio_entries(lang);

CREATE TABLE IF NOT EXISTS audio_submissions (
  sid TEXT PRIMARY KEY,
  key TEXT NOT NULL,
  lang TEXT NOT NULL,
  id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('word', 'sentence')),
  text TEXT NOT NULL,
  file TEXT NOT NULL,
  mime TEXT NOT NULL,
  uploaded_by TEXT NOT NULL,
  uploaded_by_name TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_submissions_key ON audio_submissions(key);
CREATE INDEX IF NOT EXISTS idx_submissions_lang ON audio_submissions(lang);
