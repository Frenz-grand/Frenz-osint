-- Preserve existing workspace records while allowing every UI module.
CREATE TABLE workspace_records_new (
  id TEXT PRIMARY KEY NOT NULL,
  module TEXT NOT NULL CHECK (module IN (
    'UNYI',
    'Blindspot Finder',
    'Auto Investigation',
    'Username Search',
    'FRENZ Core'
  )),
  created_at TEXT NOT NULL,
  payload_json TEXT NOT NULL
);

INSERT INTO workspace_records_new (id, module, created_at, payload_json)
SELECT id, module, created_at, payload_json FROM workspace_records;

DROP TABLE workspace_records;
ALTER TABLE workspace_records_new RENAME TO workspace_records;

CREATE INDEX IF NOT EXISTS idx_workspace_records_created_at
  ON workspace_records (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_workspace_records_module
  ON workspace_records (module);

-- Shared, hashed-key rate limits for public search and first-admin setup.
CREATE TABLE IF NOT EXISTS api_rate_limits (
  scope TEXT NOT NULL,
  key_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL CHECK (attempts >= 0),
  window_started_at TEXT NOT NULL,
  PRIMARY KEY (scope, key_hash)
);

CREATE INDEX IF NOT EXISTS idx_api_rate_limits_window
  ON api_rate_limits (window_started_at);
