-- Specialbeställningar lagras separat från konventen och Inventory.
-- Kör en gång i rätt PostgreSQL-databas före driftsättning.
BEGIN;
CREATE TABLE IF NOT EXISTS commissions (
    id SERIAL PRIMARY KEY,
    title VARCHAR(160) NOT NULL CHECK (length(trim(title)) > 0),
    description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 4000),
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    maker VARCHAR(3) NOT NULL CHECK (maker IN ('T', 'M', 'T-M')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    archived_at TIMESTAMPTZ,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0)
);

-- NULL = pågående. När ett datum sätts hamnar raden i historiken.
CREATE INDEX IF NOT EXISTS commissions_archived_at_idx ON commissions(archived_at);
COMMIT;
