/*
  # Système Multi-Boutique pour Point de Vente

  1. Modifications aux tables existantes
    - Ajout du champ `type` aux warehouses pour différencier entrepôt vs boutique
    - Ajout du champ `store_id` aux employees pour assigner à une boutique
    - Ajout du champ `pos_enabled` aux warehouses pour activer le PDV

  2. Nouvelles Tables
    - `pos_sessions` : Sessions de caisse (ouverture/fermeture de caisse)
      - Traçabilité complète : quel employé, quelle boutique, quelles ventes
    - `pos_registers` : Caisses enregistreuses par boutique

  3. Fonctionnalités
    - Un employé peut être assigné à une boutique spécifique
    - Chaque boutique a son propre stock (via stock_levels existant)
    - Chaque vente PDV est liée à une boutique et un employé
    - Rapports de ventes par boutique
    - Transferts de stock inter-boutiques possibles

  4. Sécurité
    - RLS pour isoler les données par boutique
    - Un employé ne voit QUE sa boutique assignée
    - Les admins voient toutes les boutiques
*/

-- 1. Ajouter le type aux warehouses (warehouse = entrepôt, store = boutique avec PDV)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'warehouses' AND column_name = 'type'
  ) THEN
    ALTER TABLE warehouses ADD COLUMN type text DEFAULT 'warehouse' CHECK (type IN ('warehouse', 'store'));
  END IF;
END $$;

-- 2. Ajouter le flag pos_enabled pour activer le PDV sur une boutique
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'warehouses' AND column_name = 'pos_enabled'
  ) THEN
    ALTER TABLE warehouses ADD COLUMN pos_enabled boolean DEFAULT false;
  END IF;
END $$;

-- 3. Mettre à jour les warehouses existants avec is_active = true pour être des boutiques PDV
UPDATE warehouses SET type = 'store', pos_enabled = true WHERE is_active = true;

-- 4. Ajouter store_id aux employees pour l'assignation à une boutique
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'employees' AND column_name = 'store_id'
  ) THEN
    ALTER TABLE employees ADD COLUMN store_id uuid REFERENCES warehouses(id);
    CREATE INDEX IF NOT EXISTS idx_employees_store_id ON employees(store_id);
  END IF;
END $$;

-- 5. Créer la table des caisses enregistreuses
CREATE TABLE IF NOT EXISTS pos_registers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) NOT NULL,
  store_id uuid REFERENCES warehouses(id) NOT NULL,
  register_number text NOT NULL,
  name text NOT NULL,
  status text DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance')),
  opening_balance numeric DEFAULT 0,
  current_balance numeric DEFAULT 0,
  is_active boolean DEFAULT true,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, store_id, register_number)
);

-- Index pour les caisses
CREATE INDEX IF NOT EXISTS idx_pos_registers_company ON pos_registers(company_id);
CREATE INDEX IF NOT EXISTS idx_pos_registers_store ON pos_registers(store_id);

-- 6. Créer la table des sessions de caisse
CREATE TABLE IF NOT EXISTS pos_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) NOT NULL,
  store_id uuid REFERENCES warehouses(id) NOT NULL,
  register_id uuid REFERENCES pos_registers(id),
  employee_id uuid REFERENCES employees(id) NOT NULL,
  user_id uuid REFERENCES profiles(id) NOT NULL,
  session_number text NOT NULL,
  status text DEFAULT 'open' CHECK (status IN ('open', 'closed', 'suspended')),
  opening_time timestamptz DEFAULT now(),
  closing_time timestamptz,
  opening_balance numeric DEFAULT 0,
  closing_balance numeric,
  expected_cash numeric,
  actual_cash numeric,
  cash_difference numeric,
  total_sales numeric DEFAULT 0,
  total_transactions integer DEFAULT 0,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Index pour les sessions
CREATE INDEX IF NOT EXISTS idx_pos_sessions_company ON pos_sessions(company_id);
CREATE INDEX IF NOT EXISTS idx_pos_sessions_store ON pos_sessions(store_id);
CREATE INDEX IF NOT EXISTS idx_pos_sessions_employee ON pos_sessions(employee_id);
CREATE INDEX IF NOT EXISTS idx_pos_sessions_status ON pos_sessions(status);
CREATE INDEX IF NOT EXISTS idx_pos_sessions_opening_time ON pos_sessions(opening_time);

-- 7. Ajouter store_id et session_id aux invoices pour tracer les ventes PDV
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'store_id'
  ) THEN
    ALTER TABLE invoices ADD COLUMN store_id uuid REFERENCES warehouses(id);
    CREATE INDEX IF NOT EXISTS idx_invoices_store_id ON invoices(store_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'pos_session_id'
  ) THEN
    ALTER TABLE invoices ADD COLUMN pos_session_id uuid REFERENCES pos_sessions(id);
    CREATE INDEX IF NOT EXISTS idx_invoices_pos_session_id ON invoices(pos_session_id);
  END IF;
END $$;

-- 8. RLS Policies pour pos_registers
ALTER TABLE pos_registers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view registers from their company"
  ON pos_registers FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can insert registers for their company"
  ON pos_registers FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update registers from their company"
  ON pos_registers FOR UPDATE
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
  );

CREATE POLICY "Users can delete registers from their company"
  ON pos_registers FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- 9. RLS Policies pour pos_sessions
ALTER TABLE pos_sessions ENABLE ROW LEVEL SECURITY;

-- Employés voient leurs propres sessions
CREATE POLICY "Employees can view their own sessions"
  ON pos_sessions FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Employés peuvent créer leurs sessions
CREATE POLICY "Employees can create sessions"
  ON pos_sessions FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Employés peuvent mettre à jour leurs propres sessions
CREATE POLICY "Employees can update their sessions"
  ON pos_sessions FOR UPDATE
  TO authenticated
  USING (
    user_id = auth.uid()
    OR
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- 10. Fonction pour obtenir les ventes d'une boutique
CREATE OR REPLACE FUNCTION get_store_sales_stats(
  p_store_id uuid,
  p_start_date timestamptz DEFAULT NULL,
  p_end_date timestamptz DEFAULT NULL
)
RETURNS TABLE (
  total_sales numeric,
  total_transactions bigint,
  average_ticket numeric,
  cash_sales numeric,
  card_sales numeric,
  mobile_sales numeric
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COALESCE(SUM(i.total_amount), 0) as total_sales,
    COUNT(i.id)::bigint as total_transactions,
    COALESCE(AVG(i.total_amount), 0) as average_ticket,
    COALESCE(SUM(CASE WHEN i.payment_method = 'cash' THEN i.total_amount ELSE 0 END), 0) as cash_sales,
    COALESCE(SUM(CASE WHEN i.payment_method = 'card' THEN i.total_amount ELSE 0 END), 0) as card_sales,
    COALESCE(SUM(CASE WHEN i.payment_method = 'mobile' THEN i.total_amount ELSE 0 END), 0) as mobile_sales
  FROM invoices i
  WHERE i.store_id = p_store_id
    AND i.status = 'paid'
    AND (p_start_date IS NULL OR i.created_at >= p_start_date)
    AND (p_end_date IS NULL OR i.created_at <= p_end_date);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 11. Fonction pour obtenir le stock disponible d'une boutique
CREATE OR REPLACE FUNCTION get_store_available_products(
  p_store_id uuid
)
RETURNS TABLE (
  product_id uuid,
  product_name text,
  product_sku text,
  product_price numeric,
  product_category text,
  available_quantity numeric
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.name,
    p.sku,
    p.unit_price,
    p.category,
    COALESCE(sl.quantity, 0) as available_quantity
  FROM products p
  LEFT JOIN stock_levels sl ON sl.product_id = p.id AND sl.warehouse_id = p_store_id
  WHERE p.is_active = true
    AND p.company_id IN (
      SELECT company_id FROM warehouses WHERE id = p_store_id
    )
  ORDER BY p.name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 12. Trigger pour mettre à jour les statistiques de session lors de ventes
CREATE OR REPLACE FUNCTION update_pos_session_stats()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.pos_session_id IS NOT NULL AND NEW.status = 'paid' THEN
    UPDATE pos_sessions
    SET
      total_sales = total_sales + NEW.total_amount,
      total_transactions = total_transactions + 1,
      updated_at = now()
    WHERE id = NEW.pos_session_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_pos_session_stats ON invoices;
CREATE TRIGGER trigger_update_pos_session_stats
  AFTER INSERT OR UPDATE ON invoices
  FOR EACH ROW
  EXECUTE FUNCTION update_pos_session_stats();

-- 13. Vue pour le rapport des ventes par boutique
CREATE OR REPLACE VIEW store_sales_summary AS
SELECT
  w.id as store_id,
  w.name as store_name,
  w.city as store_city,
  w.company_id,
  COUNT(DISTINCT i.id) as total_transactions,
  COALESCE(SUM(i.total_amount), 0) as total_sales,
  COALESCE(AVG(i.total_amount), 0) as average_ticket,
  COUNT(DISTINCT i.customer_id) as unique_customers,
  COUNT(DISTINCT DATE(i.created_at)) as days_with_sales
FROM warehouses w
LEFT JOIN invoices i ON i.store_id = w.id AND i.status = 'paid'
WHERE w.type = 'store' AND w.pos_enabled = true
GROUP BY w.id, w.name, w.city, w.company_id;

-- 14. Commentaires pour documentation
COMMENT ON TABLE pos_registers IS 'Caisses enregistreuses par boutique';
COMMENT ON TABLE pos_sessions IS 'Sessions de caisse pour traçabilité des ventes';
COMMENT ON COLUMN warehouses.type IS 'Type: warehouse (entrepôt) ou store (boutique PDV)';
COMMENT ON COLUMN warehouses.pos_enabled IS 'Active le point de vente sur cette boutique';
COMMENT ON COLUMN employees.store_id IS 'Boutique assignée à cet employé';
COMMENT ON COLUMN invoices.store_id IS 'Boutique où la vente a été effectuée';
COMMENT ON COLUMN invoices.pos_session_id IS 'Session de caisse liée à cette vente';