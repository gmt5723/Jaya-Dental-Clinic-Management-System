CREATE TABLE IF NOT EXISTS clinic_collections (
  collection_name TEXT PRIMARY KEY,
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
