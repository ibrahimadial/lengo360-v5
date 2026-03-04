/*
  # Corriger le statut des factures fournisseur dans le trigger

  1. Problème
    - La fonction auto_create_supplier_invoice_for_order() utilise le statut 'received'
    - Mais les statuts valides sont: pending, paid, partially_paid, overdue, cancelled

  2. Solution
    - Utiliser 'pending' au lieu de 'received' pour les nouvelles factures fournisseur

  3. Sécurité
    - Aucun impact sur les RLS existantes
*/

-- ============================================================================
-- FONCTION CORRIGÉE: AUTO_CREATE_SUPPLIER_INVOICE_FOR_ORDER
-- ============================================================================
CREATE OR REPLACE FUNCTION auto_create_supplier_invoice_for_order()
RETURNS TRIGGER AS $$
DECLARE
  v_invoice_id uuid;
  v_invoice_number text;
  v_due_date date;
  v_payment_days int := 30;
  v_should_create_invoice boolean := false;
BEGIN
  -- Déterminer si on doit créer une facture fournisseur
  IF TG_OP = 'INSERT' THEN
    -- Sur INSERT: créer si le statut initial nécessite une facture
    v_should_create_invoice := NEW.status IN ('confirmed', 'processing', 'shipped', 'delivered');
  ELSIF TG_OP = 'UPDATE' THEN
    -- Sur UPDATE: créer si on passe d'un statut sans facture à un statut avec facture
    v_should_create_invoice := NEW.status IN ('confirmed', 'processing', 'shipped', 'delivered')
                               AND (OLD.status IS NULL OR OLD.status NOT IN ('confirmed', 'processing', 'shipped', 'delivered'));
  END IF;

  -- ============================================================================
  -- CRÉATION DE FACTURE FOURNISSEUR POUR LES COMMANDES FOURNISSEUR
  -- ============================================================================
  -- Les commandes fournisseur (order_type = 'supplier' ou 'purchase') doivent générer
  -- des factures fournisseur (table supplier_invoices)

  IF v_should_create_invoice
     AND NEW.order_type IN ('supplier', 'purchase')  -- FILTRE: Uniquement commandes fournisseur
     AND NEW.supplier_id IS NOT NULL                 -- SÉCURITÉ: supplier_id doit exister
     AND NOT EXISTS (SELECT 1 FROM supplier_invoices WHERE order_id = NEW.id) THEN

    -- Générer le numéro de facture fournisseur unique
    SELECT 'FINV-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD((
      SELECT COUNT(*) + 1
      FROM supplier_invoices
      WHERE company_id = NEW.company_id
      AND DATE(created_at) = CURRENT_DATE
    )::text, 4, '0')
    INTO v_invoice_number;

    -- Calculer la date d'échéance
    v_due_date := CURRENT_DATE + INTERVAL '1 day' * v_payment_days;

    -- Créer la facture fournisseur
    INSERT INTO supplier_invoices (
      company_id,
      supplier_id,
      order_id,
      invoice_number,
      invoice_date,
      due_date,
      title,
      description,
      status,
      payment_method,
      total_amount,
      amount_paid,
      currency,
      notes,
      created_at,
      updated_at
    )
    VALUES (
      NEW.company_id,
      NEW.supplier_id,
      NEW.id,
      v_invoice_number,
      CURRENT_DATE,
      v_due_date,
      COALESCE(NEW.title, 'Facture Fournisseur - ' || NEW.order_number),
      NEW.description,
      'pending',  -- CORRECTION: Utiliser 'pending' au lieu de 'received'
      NEW.payment_method,
      NEW.total_amount,
      0,  -- Pas encore payée
      NEW.currency,
      NEW.notes,
      NOW(),
      NOW()
    )
    RETURNING id INTO v_invoice_id;

    -- Copier les items de la commande vers la facture fournisseur
    INSERT INTO supplier_invoice_items (
      invoice_id,
      product_id,
      description,
      quantity,
      unit_price,
      created_at
    )
    SELECT
      v_invoice_id,
      oi.product_id,
      COALESCE(oi.name || CASE WHEN oi.description IS NOT NULL AND oi.description != '' THEN ' - ' || oi.description ELSE '' END, oi.name, oi.description, 'Article'),
      oi.quantity,
      oi.unit_price,
      NOW()
    FROM order_items oi
    WHERE oi.order_id = NEW.id;

  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION auto_create_supplier_invoice_for_order() IS
'Crée automatiquement une facture fournisseur (supplier_invoices) avec statut pending quand une commande fournisseur atteint un statut confirmé';
