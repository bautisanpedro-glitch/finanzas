-- ================================================================
-- MIGRACIÓN 002 — Personas, Deudas, Ingresos y categorías de hogar
-- Ejecutar completo en el SQL Editor de Supabase. Es idempotente:
-- se puede correr más de una vez sin romper nada.
-- ================================================================

-- ----------------------------------------------------------------
-- 1) PERSONAS del hogar (quién pagó cada gasto)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS people (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  emoji TEXT NOT NULL DEFAULT '👤',
  color TEXT NOT NULL DEFAULT '#6366F1',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------
-- 2) Columnas nuevas en expenses
--    paid_by      → quién puso la plata
--    reimbursable → true: hay que devolverle la plata (va a Deudas)
--                   false: gasto común del hogar (solo descuenta del ingreso)
-- ----------------------------------------------------------------
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS paid_by UUID REFERENCES people(id) ON DELETE SET NULL;
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS reimbursable BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS expenses_paid_by_idx ON expenses(paid_by);
CREATE INDEX IF NOT EXISTS expenses_reimbursable_idx ON expenses(paid_by, reimbursable);

-- ----------------------------------------------------------------
-- 3) INGRESOS (la plata que entra al hogar)
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS incomes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  amount NUMERIC(12,2) NOT NULL,
  description TEXT,
  person_id UUID REFERENCES people(id) ON DELETE SET NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS incomes_received_at_idx ON incomes(received_at DESC);

-- ----------------------------------------------------------------
-- 4) SETTLEMENTS — transferencias ya hechas para saldar una deuda.
--    Sin esto la deuda se acumularía para siempre.
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS settlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  note TEXT,
  settled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS settlements_person_idx ON settlements(person_id);

-- ----------------------------------------------------------------
-- 5) RLS — lectura para anon, escrituras solo por service_role
-- ----------------------------------------------------------------
ALTER TABLE people ENABLE ROW LEVEL SECURITY;
ALTER TABLE incomes ENABLE ROW LEVEL SECURITY;
ALTER TABLE settlements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_people" ON people;
DROP POLICY IF EXISTS "anon_read_incomes" ON incomes;
DROP POLICY IF EXISTS "anon_read_settlements" ON settlements;

CREATE POLICY "anon_read_people" ON people FOR SELECT TO anon USING (true);
CREATE POLICY "anon_read_incomes" ON incomes FOR SELECT TO anon USING (true);
CREATE POLICY "anon_read_settlements" ON settlements FOR SELECT TO anon USING (true);

-- ----------------------------------------------------------------
-- 6) Realtime en las tablas nuevas (tolera que ya estén agregadas)
-- ----------------------------------------------------------------
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE people;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE incomes;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE settlements;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ----------------------------------------------------------------
-- 7) CATEGORÍAS — deduplicar por nombre antes de poner el UNIQUE
--    (si el seed original corrió dos veces hay duplicados)
-- ----------------------------------------------------------------

-- Reapuntar expenses de los duplicados al registro que se conserva
WITH ranked AS (
  SELECT id,
         ROW_NUMBER() OVER (PARTITION BY name ORDER BY created_at, id) AS rn,
         FIRST_VALUE(id) OVER (PARTITION BY name ORDER BY created_at, id) AS keep_id
  FROM categories
)
UPDATE expenses e
   SET category_id = r.keep_id
  FROM ranked r
 WHERE e.category_id = r.id AND r.rn > 1;

-- Idem para receipt_items
WITH ranked AS (
  SELECT id,
         ROW_NUMBER() OVER (PARTITION BY name ORDER BY created_at, id) AS rn,
         FIRST_VALUE(id) OVER (PARTITION BY name ORDER BY created_at, id) AS keep_id
  FROM categories
)
UPDATE receipt_items ri
   SET category_id = r.keep_id
  FROM ranked r
 WHERE ri.category_id = r.id AND r.rn > 1;

-- Borrar los duplicados
WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY name ORDER BY created_at, id) AS rn
  FROM categories
)
DELETE FROM categories
 WHERE id IN (SELECT id FROM ranked WHERE rn > 1);

-- Ahora sí, nombre único
CREATE UNIQUE INDEX IF NOT EXISTS categories_name_key ON categories(name);

-- ----------------------------------------------------------------
-- 8) Set completo de categorías de un hogar argentino.
--    monthly_budget arranca en 0: los topes los definís desde
--    la pantalla Presupuesto (no inventamos números).
-- ----------------------------------------------------------------
INSERT INTO categories (name, monthly_budget, color, icon, sort_order) VALUES
  ('Alquiler',            0, '#7C3AED', '🏠',  1),
  ('Expensas',            0, '#8B5CF6', '🏢',  2),
  ('Luz',                 0, '#F59E0B', '⚡',  3),
  ('Gas',                 0, '#EF4444', '🔥',  4),
  ('Agua',                0, '#06B6D4', '💧',  5),
  ('Internet',            0, '#3B82F6', '📶',  6),
  ('Celular',             0, '#6366F1', '📱',  7),
  ('Supermercado',        0, '#F97316', '🛒',  8),
  ('Verdulería',          0, '#22C55E', '🥬',  9),
  ('Carnicería',          0, '#DC2626', '🥩', 10),
  ('Panadería',           0, '#D97706', '🥖', 11),
  ('Kiosco',              0, '#EC4899', '🍫', 12),
  ('Farmacia',            0, '#10B981', '💊', 13),
  ('Salud',               0, '#14B8A6', '🩺', 14),
  ('Nafta',               0, '#0EA5E9', '⛽', 15),
  ('Transporte',          0, '#2563EB', '🚌', 16),
  ('Restaurantes',        0, '#F43F5E', '🍽️', 17),
  ('Delivery',            0, '#FB7185', '🛵', 18),
  ('Suscripciones',       0, '#A855F7', '📺', 19),
  ('Entretenimiento',     0, '#E879F9', '🎬', 20),
  ('Indumentaria',        0, '#EAB308', '👕', 21),
  ('Limpieza',            0, '#84CC16', '🧽', 22),
  ('Perfumería',          0, '#F472B6', '🧴', 23),
  ('Hogar y ferretería',  0, '#78716C', '🔧', 24),
  ('Mascotas',            0, '#A78BFA', '🐾', 25),
  ('Educación',           0, '#0D9488', '📚', 26),
  ('Regalos',             0, '#FB923C', '🎁', 27),
  ('Impuestos',           0, '#64748B', '🧾', 28),
  ('Otros',               0, '#6B7280', '💳', 29)
ON CONFLICT (name) DO NOTHING;

-- ----------------------------------------------------------------
-- 9) Verificación
-- ----------------------------------------------------------------
SELECT 'categories' AS tabla, count(*) AS filas FROM categories
UNION ALL SELECT 'people',      count(*) FROM people
UNION ALL SELECT 'expenses',    count(*) FROM expenses
UNION ALL SELECT 'incomes',     count(*) FROM incomes
UNION ALL SELECT 'settlements', count(*) FROM settlements;
