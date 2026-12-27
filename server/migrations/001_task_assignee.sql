-- Kör en gång i rätt PostgreSQL-databas innan ni tilldelar uppgifter.
-- Äldre uppgifter får NULL (Ej tilldelad). Filen går att köra igen.
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assignee TEXT
  CHECK (assignee IN ('T','M','T-M'));
