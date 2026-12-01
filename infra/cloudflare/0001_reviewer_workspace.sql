-- Dedicated Exact Match D1 only. No reviewer is provisioned automatically.
CREATE TABLE IF NOT EXISTS reviewer_members (
  subject TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','reviewer')),
  enabled INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0,1))
);
CREATE TABLE IF NOT EXISTS recon_workspace_state (
  workspace_key TEXT PRIMARY KEY NOT NULL CHECK (workspace_key = 'exact-match'),
  state TEXT NOT NULL CHECK (json_valid(state)),
  revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0),
  updated_at TEXT,
  updated_by TEXT
);
-- Do not initialize a replacement workspace until the migration/empty-state decision is approved.
