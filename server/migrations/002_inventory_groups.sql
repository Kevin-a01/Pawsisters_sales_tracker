-- Produktgrupper för Inventory. Befintliga produkter förblir fristående (NULL).
-- Kör en gång i rätt PostgreSQL-databas före driftsättning av variantfunktionen.
BEGIN;
CREATE TABLE IF NOT EXISTS inventory_groups (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL CHECK (length(trim(name)) > 0)
);

-- Förhindra att två grupper av misstag får samma namn oavsett versaler.
CREATE UNIQUE INDEX IF NOT EXISTS inventory_groups_name_unique
    ON inventory_groups (lower(trim(name)));

-- Om en grupp tas bort behålls alla dess produkter, bilder, priser och saldon.
ALTER TABLE inventory
    ADD COLUMN IF NOT EXISTS group_id INTEGER REFERENCES inventory_groups(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS inventory_group_id_idx ON inventory(group_id);
COMMIT;
