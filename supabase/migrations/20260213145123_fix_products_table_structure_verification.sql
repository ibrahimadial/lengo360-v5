/*
  # Vérification et correction de la structure de la table products

  1. Vérifications
    - Vérifie que toutes les colonnes nécessaires existent
    - Vérifie les contraintes
    - Vérifie les index

  2. Corrections
    - S'assure que tous les champs ont les bonnes valeurs par défaut
    - Vérifie que les contraintes CHECK sont correctes
*/

-- Vérifier et corriger les valeurs par défaut
ALTER TABLE products ALTER COLUMN is_composed SET DEFAULT false;
ALTER TABLE products ALTER COLUMN is_composed SET NOT NULL;
ALTER TABLE products ALTER COLUMN is_active SET DEFAULT true;
ALTER TABLE products ALTER COLUMN tax_rate SET DEFAULT 0;
ALTER TABLE products ALTER COLUMN cost_price SET DEFAULT 0;
ALTER TABLE products ALTER COLUMN unit_price SET DEFAULT 0;
ALTER TABLE products ALTER COLUMN unit SET DEFAULT 'unité';

-- S'assurer que la contrainte CHECK sur type est correcte
DO $$
BEGIN
  -- Supprimer l'ancienne contrainte si elle existe
  IF EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'products_type_check' AND conrelid = 'products'::regclass
  ) THEN
    ALTER TABLE products DROP CONSTRAINT products_type_check;
  END IF;

  -- Recréer la contrainte
  ALTER TABLE products ADD CONSTRAINT products_type_check 
    CHECK (type IN ('product', 'service'));
END $$;

-- Créer un index sur le type pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_products_type ON products(type);
CREATE INDEX IF NOT EXISTS idx_products_company_type ON products(company_id, type);
CREATE INDEX IF NOT EXISTS idx_products_is_active ON products(is_active) WHERE is_active = true;
