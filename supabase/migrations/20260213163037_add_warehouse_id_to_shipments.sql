/*
  # Ajouter la colonne warehouse_id à la table shipments

  1. Modifications
    - Ajouter warehouse_id comme foreign key vers warehouses
    - Ajouter invoice_id si elle manque aussi
    
  2. Sécurité
    - Aucune modification RLS nécessaire
*/

-- Ajouter warehouse_id si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'shipments' AND column_name = 'warehouse_id'
  ) THEN
    ALTER TABLE shipments ADD COLUMN warehouse_id uuid REFERENCES warehouses(id);
  END IF;
END $$;

-- Ajouter invoice_id si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'shipments' AND column_name = 'invoice_id'
  ) THEN
    ALTER TABLE shipments ADD COLUMN invoice_id uuid REFERENCES invoices(id);
  END IF;
END $$;

-- Ajouter des commentaires
COMMENT ON COLUMN shipments.warehouse_id IS 'Entrepôt d''origine de l''expédition';
COMMENT ON COLUMN shipments.invoice_id IS 'Facture associée à l''expédition';