CREATE TABLE IF NOT EXISTS workspace_records (
  id TEXT PRIMARY KEY NOT NULL,
  module TEXT NOT NULL CHECK (module IN (
    'UNYI',
    'Blindspot Finder',
    'Auto Investigation',
    'Username Search'
  )),
  created_at TEXT NOT NULL,
  payload_json TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_workspace_records_created_at
  ON workspace_records (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_workspace_records_module
  ON workspace_records (module);
