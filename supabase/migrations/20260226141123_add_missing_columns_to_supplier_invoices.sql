/*
  # Ajouter les colonnes manquantes à supplier_invoices

  1. Colonnes à ajouter
    - order_id: Référence vers la commande fournisseur
    - title: Titre de la facture
    - payment_method: Méthode de paiement
    - currency: Devise (GNF par défaut)

  2. Corrections
    - Rendre supplier_id nullable (peut ne pas avoir de fournisseur assigné au moment de la création)
    - Renommer balance_due en amount_due pour cohérence avec les factures client

  3. Sécurité
    - Aucun impact sur les RLS existantes
*/

-- Ajouter la colonne order_id
ALTER TABLE supplier_invoices
ADD COLUMN IF NOT EXISTS order_id uuid REFERENCES orders(id) ON DELETE SET NULL;

-- Ajouter la colonne title
ALTER TABLE supplier_invoices
ADD COLUMN IF NOT EXISTS title text;

-- Ajouter la colonne payment_method
ALTER TABLE supplier_invoices
ADD COLUMN IF NOT EXISTS payment_method text
CHECK (payment_method IN ('virement', 'especes', 'cheque', 'mobile_money', 'carte_bancaire'));

-- Ajouter la colonne currency
ALTER TABLE supplier_invoices
ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'GNF';

-- Rendre supplier_id nullable
ALTER TABLE supplier_invoices
ALTER COLUMN supplier_id DROP NOT NULL;

-- Vérifier si la colonne balance_due existe et la renommer en amount_due
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'supplier_invoices'
    AND column_name = 'balance_due'
  ) THEN
    -- Renommer balance_due en amount_due
    ALTER TABLE supplier_invoices RENAME COLUMN balance_due TO amount_due;
  END IF;
END $$;

-- S'assurer que amount_due existe (colonne calculée)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'supplier_invoices'
    AND column_name = 'amount_due'
  ) THEN
    ALTER TABLE supplier_invoices
    ADD COLUMN amount_due numeric(15,2) GENERATED ALWAYS AS (total_amount - COALESCE(amount_paid, 0)) STORED;
  END IF;
END $$;

-- Créer un index sur order_id pour les recherches
CREATE INDEX IF NOT EXISTS idx_supplier_invoices_order_id ON supplier_invoices(order_id);

-- Créer un index sur supplier_id pour les recherches
CREATE INDEX IF NOT EXISTS idx_supplier_invoices_supplier_id ON supplier_invoices(supplier_id);

COMMENT ON COLUMN supplier_invoices.order_id IS 'Référence vers la commande fournisseur d''origine';
COMMENT ON COLUMN supplier_invoices.title IS 'Titre de la facture fournisseur';
COMMENT ON COLUMN supplier_invoices.payment_method IS 'Méthode de paiement utilisée';
COMMENT ON COLUMN supplier_invoices.currency IS 'Devise de la facture (GNF par défaut)';
