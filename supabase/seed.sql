INSERT INTO categories (name, monthly_budget, color, icon, sort_order) VALUES
  ('Vivienda',        600000, '#7C3AED', '🏠', 1),
  ('Alimentación',    450000, '#F97316', '🛒', 2),
  ('Transporte',      400000, '#3B82F6', '🚗', 3),
  ('Entretenimiento', 250000, '#EC4899', '🎮', 4),
  ('Salud',           150000, '#10B981', '💊', 5),
  ('Restaurantes',    200000, '#F43F5E', '🍽️', 6),
  ('Indumentaria',    300000, '#EAB308', '👔', 7),
  ('Educación',       200000, '#14B8A6', '📚', 8),
  ('Mascotas',        100000, '#8B5CF6', '🐾', 9),
  ('Tecnología',      150000, '#6366F1', '💻', 10),
  ('Otros',           300000, '#6B7280', '💳', 11)
ON CONFLICT DO NOTHING;
