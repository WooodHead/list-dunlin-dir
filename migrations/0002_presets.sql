CREATE TABLE budget_presets (
  id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL,
  label TEXT NOT NULL,
  subscribers INTEGER NOT NULL CHECK (subscribers >= 100 AND subscribers <= 1000000),
  sends_per_month INTEGER NOT NULL CHECK (sends_per_month >= 1 AND sends_per_month <= 60),
  billing_cycle TEXT NOT NULL CHECK (billing_cycle IN ('annual', 'monthly')),
  slugs_json TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX budget_presets_account ON budget_presets(account_id, updated_at DESC);
