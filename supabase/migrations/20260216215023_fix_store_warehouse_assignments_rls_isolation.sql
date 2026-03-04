/*
  # Correction de l'isolation RLS pour store_warehouse_assignments

  1. Problème identifié
    - Des boutiques peuvent voir/être assignées à des entrepôts d'autres entreprises
    - Violation de l'isolation SaaS entre entreprises
  
  2. Solutions appliquées
    - Ajout d'une contrainte CHECK pour vérifier que store, warehouse et company_id appartiennent à la même entreprise
    - Renforcement des politiques RLS
    - Ajout d'une fonction de validation
  
  3. Sécurité
    - Garantit que les assignations ne peuvent se faire qu'au sein de la même entreprise
    - Empêche tout accès cross-company
*/

-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Users can view store warehouse assignments" ON store_warehouse_assignments;
DROP POLICY IF EXISTS "Users can create store warehouse assignments" ON store_warehouse_assignments;
DROP POLICY IF EXISTS "Users can update store warehouse assignments" ON store_warehouse_assignments;
DROP POLICY IF EXISTS "Users can delete store warehouse assignments" ON store_warehouse_assignments;

-- Fonction pour vérifier que le store et le warehouse appartiennent à la même entreprise
CREATE OR REPLACE FUNCTION validate_store_warehouse_same_company()
RETURNS TRIGGER AS $$
DECLARE
  v_store_company_id uuid;
  v_warehouse_company_id uuid;
BEGIN
  -- Vérifier que le store appartient à l'entreprise
  SELECT company_id INTO v_store_company_id
  FROM warehouses
  WHERE id = NEW.store_id AND type = 'store';
  
  IF v_store_company_id IS NULL THEN
    RAISE EXCEPTION 'Invalid store_id or not a store';
  END IF;
  
  -- Vérifier que le warehouse appartient à l'entreprise
  SELECT company_id INTO v_warehouse_company_id
  FROM warehouses
  WHERE id = NEW.warehouse_id AND type = 'warehouse';
  
  IF v_warehouse_company_id IS NULL THEN
    RAISE EXCEPTION 'Invalid warehouse_id or not a warehouse';
  END IF;
  
  -- Vérifier que les deux appartiennent à la même entreprise que celle spécifiée
  IF v_store_company_id != NEW.company_id OR v_warehouse_company_id != NEW.company_id THEN
    RAISE EXCEPTION 'Store, warehouse and company_id must belong to the same company';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger pour valider avant insert/update
DROP TRIGGER IF EXISTS validate_store_warehouse_company ON store_warehouse_assignments;
CREATE TRIGGER validate_store_warehouse_company
  BEFORE INSERT OR UPDATE ON store_warehouse_assignments
  FOR EACH ROW
  EXECUTE FUNCTION validate_store_warehouse_same_company();

-- Nouvelles politiques RLS plus strictes
CREATE POLICY "Users can view own company store warehouse assignments"
  ON store_warehouse_assignments FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM warehouses w1 
      WHERE w1.id = store_id 
      AND w1.company_id = store_warehouse_assignments.company_id
      AND w1.type = 'store'
    )
    AND EXISTS (
      SELECT 1 FROM warehouses w2 
      WHERE w2.id = warehouse_id 
      AND w2.company_id = store_warehouse_assignments.company_id
      AND w2.type = 'warehouse'
    )
  );

CREATE POLICY "Users can create own company store warehouse assignments"
  ON store_warehouse_assignments FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM warehouses w1 
      WHERE w1.id = store_id 
      AND w1.company_id = company_id
      AND w1.type = 'store'
    )
    AND EXISTS (
      SELECT 1 FROM warehouses w2 
      WHERE w2.id = warehouse_id 
      AND w2.company_id = company_id
      AND w2.type = 'warehouse'
    )
  );

CREATE POLICY "Users can update own company store warehouse assignments"
  ON store_warehouse_assignments FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM warehouses w1 
      WHERE w1.id = store_id 
      AND w1.company_id = company_id
      AND w1.type = 'store'
    )
    AND EXISTS (
      SELECT 1 FROM warehouses w2 
      WHERE w2.id = warehouse_id 
      AND w2.company_id = company_id
      AND w2.type = 'warehouse'
    )
  );

CREATE POLICY "Users can delete own company store warehouse assignments"
  ON store_warehouse_assignments FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Nettoyer les assignations invalides existantes (cross-company)
DELETE FROM store_warehouse_assignments
WHERE id IN (
  SELECT swa.id
  FROM store_warehouse_assignments swa
  LEFT JOIN warehouses w_store ON w_store.id = swa.store_id
  LEFT JOIN warehouses w_warehouse ON w_warehouse.id = swa.warehouse_id
  WHERE w_store.company_id != swa.company_id
     OR w_warehouse.company_id != swa.company_id
     OR w_store.company_id != w_warehouse.company_id
     OR w_store.type != 'store'
     OR w_warehouse.type != 'warehouse'
);

-- Créer un index pour améliorer les performances des vérifications
CREATE INDEX IF NOT EXISTS idx_warehouses_company_type ON warehouses(company_id, type);

COMMENT ON FUNCTION validate_store_warehouse_same_company() IS 'Valide que le store et le warehouse appartiennent à la même entreprise avant insert/update';
COMMENT ON TABLE store_warehouse_assignments IS 'Assignations entre boutiques et entrepôts - isolation SaaS stricte';
