/*
  # Ajouter le module Boutiques et activer automatiquement les modules selon le business_type

  1. Modifications
    - Ajouter le module "stores" (Gestion des Boutiques)
    - Ajouter le module "warehouses" (Gestion des Entrepôts)
    - Modifier le trigger pour activer automatiquement les modules selon business_type
    - Activer automatiquement POS, Stock, Stores, Warehouses, Shipments pour "products" et "both"

  2. Modules à activer pour business_type = 'products' ou 'both':
    - pos (Point de Vente)
    - stock (Gestion de Stock)
    - stores (Gestion des Boutiques)
    - warehouses (Gestion des Entrepôts)
    - shipments (Gestion des Expéditions)
*/

-- Ajouter les modules manquants
INSERT INTO available_modules (module_code, module_name, description, icon, is_active) VALUES
  ('stores', 'Gestion des Boutiques', 'Gestion multi-boutiques et assignation des stocks', 'Store', true),
  ('warehouses', 'Gestion des Entrepôts', 'Gestion des entrepôts et emplacements de stockage', 'Warehouse', true)
ON CONFLICT (module_code) DO UPDATE SET
  module_name = EXCLUDED.module_name,
  description = EXCLUDED.description;

-- Créer une fonction pour activer automatiquement les modules selon business_type
CREATE OR REPLACE FUNCTION auto_enable_modules_for_business_type()
RETURNS TRIGGER AS $$
BEGIN
  -- Modules à activer pour les entreprises de type "products" ou "both"
  IF NEW.business_type IN ('products', 'both') THEN
    INSERT INTO company_modules (company_id, module_code, enabled_by)
    SELECT
      NEW.id,
      am.module_code,
      NULL
    FROM available_modules am
    WHERE am.is_active = true
      AND am.module_code IN ('pos', 'stock', 'stores', 'warehouses', 'shipments')
    ON CONFLICT (company_id, module_code) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Supprimer le trigger s'il existe
DROP TRIGGER IF EXISTS auto_enable_modules_business_type_trigger ON companies;

-- Créer le trigger pour les nouvelles entreprises
CREATE TRIGGER auto_enable_modules_business_type_trigger
AFTER INSERT ON companies
FOR EACH ROW
EXECUTE FUNCTION auto_enable_modules_for_business_type();

-- Activer les modules pour les entreprises existantes de type "products" ou "both"
DO $$
DECLARE
  company_record RECORD;
BEGIN
  FOR company_record IN
    SELECT id FROM companies
    WHERE business_type IN ('products', 'both')
  LOOP
    -- Activer les modules pour chaque entreprise
    INSERT INTO company_modules (company_id, module_code, enabled_by)
    SELECT
      company_record.id,
      am.module_code,
      NULL
    FROM available_modules am
    WHERE am.is_active = true
      AND am.module_code IN ('pos', 'stock', 'stores', 'warehouses', 'shipments')
    ON CONFLICT (company_id, module_code) DO NOTHING;
  END LOOP;
END $$;
