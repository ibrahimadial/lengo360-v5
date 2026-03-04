/*
  # Ajouter les colonnes manquantes à la table warehouses

  1. Colonnes manquantes
    - email: email de contact de l'entrepôt
    - capacity: capacité de stockage de l'entrepôt
    - status: statut de l'entrepôt (active, inactive, maintenance)

  2. Modifications
    - Ajouter la colonne email
    - Ajouter la colonne capacity
    - Ajouter la colonne status avec valeurs par défaut
*/

-- Ajouter la colonne email
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'warehouses' AND column_name = 'email'
  ) THEN
    ALTER TABLE warehouses ADD COLUMN email text;
  END IF;
END $$;

-- Ajouter la colonne capacity (capacité en m² ou m³)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'warehouses' AND column_name = 'capacity'
  ) THEN
    ALTER TABLE warehouses ADD COLUMN capacity numeric(10,2);
  END IF;
END $$;

-- Ajouter la colonne status
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'warehouses' AND column_name = 'status'
  ) THEN
    ALTER TABLE warehouses ADD COLUMN status text DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance'));
  END IF;
END $$;

-- Mettre à jour les entrepôts existants qui n'ont pas de statut
UPDATE warehouses 
SET status = 'active' 
WHERE status IS NULL;

-- Mettre à jour is_active en fonction du status pour cohérence
UPDATE warehouses 
SET is_active = (status = 'active')
WHERE status IS NOT NULL;

-- Ajouter des commentaires
COMMENT ON COLUMN warehouses.email IS 'Email de contact de l''entrepôt';
COMMENT ON COLUMN warehouses.capacity IS 'Capacité de stockage (en m² ou m³)';
COMMENT ON COLUMN warehouses.status IS 'Statut de l''entrepôt: active, inactive, maintenance';
