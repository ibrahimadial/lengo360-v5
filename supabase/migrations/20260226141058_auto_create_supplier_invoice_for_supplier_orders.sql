/*
  # Créer automatiquement une facture fournisseur pour les commandes fournisseur

  1. Problème
    - Actuellement, les commandes fournisseur ne génèrent pas de facture fournisseur
    - Seules les commandes client génèrent des factures client
    - Il manque une logique similaire pour les commandes fournisseur

  2. Solution
    - Créer une fonction `auto_create_supplier_invoice_for_order()`
    - Générer une facture fournisseur (supplier_invoices) quand une commande fournisseur
      atteint un statut confirmé ('confirmed', 'processing', 'shipped', 'delivered')
    - Copier les items de la commande vers la facture fournisseur

  3. Types de commandes
    - 'supplier' ou 'purchase' : Commandes fournisseur → FACTURE FOURNISSEUR
    - 'customer' ou 'sales' : Commandes client → FACTURE CLIENT (déjà géré)

  4. Sécurité
    - Fonction SECURITY DEFINER pour avoir les droits d'insertion
    - Vérification que supplier_id n'est pas NULL
    - Génération de numéro unique par entreprise
*/

-- ============================================================================
-- FONCTION: AUTO_CREATE_SUPPLIER_INVOICE_FOR_ORDER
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
      'received',  -- Statut initial: reçue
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
      COALESCE(oi.name || ' - ' || oi.description, oi.name, oi.description),
      oi.quantity,
      oi.unit_price,
      NOW()
    FROM order_items oi
    WHERE oi.order_id = NEW.id;

  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- TRIGGERS: CRÉER FACTURE FOURNISSEUR SUR INSERT/UPDATE DE COMMANDE
-- ============================================================================

-- Trigger sur INSERT
DROP TRIGGER IF EXISTS create_supplier_invoice_on_order_insert ON orders;
CREATE TRIGGER create_supplier_invoice_on_order_insert
  AFTER INSERT ON orders
  FOR EACH ROW
  EXECUTE FUNCTION auto_create_supplier_invoice_for_order();

-- Trigger sur UPDATE
DROP TRIGGER IF EXISTS create_supplier_invoice_on_order_update ON orders;
CREATE TRIGGER create_supplier_invoice_on_order_update
  AFTER UPDATE ON orders
  FOR EACH ROW
  WHEN (NEW.status IS DISTINCT FROM OLD.status)
  EXECUTE FUNCTION auto_create_supplier_invoice_for_order();

-- ============================================================================
-- COMMENTAIRES
-- ============================================================================
COMMENT ON FUNCTION auto_create_supplier_invoice_for_order() IS
'Crée automatiquement une facture fournisseur (supplier_invoices) quand une commande fournisseur atteint un statut confirmé (confirmed, processing, shipped, delivered)';
