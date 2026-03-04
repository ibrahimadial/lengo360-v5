/*
  # Insertion des catégories budgétaires par défaut

  1. Catégories de Revenus
    - Ventes
    - Services
    - Autres revenus

  2. Catégories de Dépenses
    - Personnel
    - Marketing
    - Opérations
    - IT & Technologie
    - Formation
    - Voyage
    - Locaux

  3. Catégories d'Investissement
    - Équipements
*/

-- Insertion des catégories par défaut pour toutes les entreprises
INSERT INTO budget_categories (company_id, name, code, category_type, description, color, icon)
SELECT
  c.id,
  cat.name,
  cat.code,
  cat.category_type,
  cat.description,
  cat.color,
  cat.icon
FROM companies c
CROSS JOIN (
  VALUES
    ('Personnel', 'PERS', 'expense', 'Salaires et charges sociales', '#3b82f6', 'Users'),
    ('Marketing', 'MARK', 'expense', 'Publicité et promotion', '#8b5cf6', 'Megaphone'),
    ('Opérations', 'OPER', 'expense', 'Frais opérationnels', '#10b981', 'Cog'),
    ('IT & Technologie', 'TECH', 'expense', 'Infrastructure et logiciels', '#6366f1', 'Laptop'),
    ('Ventes', 'SALE', 'revenue', 'Revenus des ventes', '#22c55e', 'TrendingUp'),
    ('Services', 'SERV', 'revenue', 'Revenus des services', '#14b8a6', 'Briefcase'),
    ('Équipements', 'EQUI', 'investment', 'Achats equipements', '#f59e0b', 'Package'),
    ('Formation', 'FORM', 'expense', 'Formation et développement', '#ec4899', 'GraduationCap'),
    ('Voyage', 'TRAV', 'expense', 'Déplacements professionnels', '#06b6d4', 'Plane'),
    ('Locaux', 'LOCA', 'expense', 'Loyer et charges', '#84cc16', 'Building')
) AS cat(name, code, category_type, description, color, icon)
WHERE NOT EXISTS (
  SELECT 1 FROM budget_categories bc
  WHERE bc.company_id = c.id AND bc.code = cat.code
);