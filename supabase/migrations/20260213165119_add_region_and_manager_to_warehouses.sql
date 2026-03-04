/*
  # Ajouter région et manager_id aux entrepôts

  1. Modifications
    - Ajouter la colonne `region` (text) pour stocker la région de l'entrepôt
    - Ajouter la colonne `manager_id` (uuid) avec clé étrangère vers employees
    - Créer un index sur manager_id pour optimiser les requêtes

  2. Notes
    - Le champ manager_name existera toujours comme fallback
    - Le manager_id est optionnel (nullable)
*/

-- Ajouter la colonne region si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'warehouses' AND column_name = 'region'
  ) THEN
    ALTER TABLE warehouses ADD COLUMN region text;
  END IF;
END $$;

-- Ajouter la colonne manager_id si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'warehouses' AND column_name = 'manager_id'
  ) THEN
    ALTER TABLE warehouses ADD COLUMN manager_id uuid REFERENCES employees(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Créer un index sur manager_id pour optimiser les requêtes
CREATE INDEX IF NOT EXISTS idx_warehouses_manager_id ON warehouses(manager_id);