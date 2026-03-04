/*
  # Corriger les contraintes foreign keys pour les catégories de produits et services

  1. Problème
    - La contrainte products_category_id_fkey pointe vers service_categories au lieu de product_categories
    - Les produits doivent utiliser product_categories
    - Les services doivent utiliser service_categories

  2. Solution
    - Supprimer la contrainte incorrecte products_category_id_fkey
    - Recréer la contrainte pour pointer vers product_categories
    - S'assurer que service_category_id pointe vers service_categories
*/

-- Supprimer l'ancienne contrainte incorrecte sur category_id
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_category_id_fkey;

-- Recréer la contrainte correcte: category_id doit pointer vers product_categories
ALTER TABLE products 
  ADD CONSTRAINT products_category_id_fkey 
  FOREIGN KEY (category_id) REFERENCES product_categories(id) ON DELETE SET NULL;

-- S'assurer que service_category_id pointe vers service_categories (devrait déjà être correct)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'products_service_category_id_fkey'
  ) THEN
    ALTER TABLE products 
      ADD CONSTRAINT products_service_category_id_fkey 
      FOREIGN KEY (service_category_id) REFERENCES service_categories(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Ajouter un commentaire pour clarifier l'usage
COMMENT ON COLUMN products.category_id IS 'Référence vers product_categories - utilisé uniquement pour les produits (type=product)';
COMMENT ON COLUMN products.service_category_id IS 'Référence vers service_categories - utilisé uniquement pour les services (type=service)';
