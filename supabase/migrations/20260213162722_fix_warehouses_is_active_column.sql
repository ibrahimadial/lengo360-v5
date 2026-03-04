/*
  # Corriger la colonne is_active de la table warehouses

  1. Modifications
    - Vérifier si la colonne is_active existe
    - Si elle n'existe pas, la créer
    - Synchroniser is_active avec status pour les enregistrements existants

  2. Sécurité
    - Aucune modification RLS nécessaire
*/

-- Ajouter la colonne is_active si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'warehouses' AND column_name = 'is_active'
  ) THEN
    ALTER TABLE warehouses ADD COLUMN is_active boolean DEFAULT true;
  END IF;
END $$;

-- Mettre à jour is_active en fonction du status pour tous les enregistrements existants
UPDATE warehouses
SET is_active = (status = 'active')
WHERE status IS NOT NULL;

-- Mettre à jour is_active = true pour les enregistrements où status est NULL
UPDATE warehouses
SET is_active = true, status = 'active'
WHERE status IS NULL;

-- S'assurer que tous les entrepôts ont un statut valide
UPDATE warehouses
SET status = 'active'
WHERE status NOT IN ('active', 'inactive', 'maintenance');

-- Ajouter un commentaire sur la colonne
COMMENT ON COLUMN warehouses.is_active IS 'Indique si l''entrepôt est actif (dérivé du statut)';