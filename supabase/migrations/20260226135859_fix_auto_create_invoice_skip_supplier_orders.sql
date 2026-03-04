/*
  # Corriger la fonction auto_create_invoice_for_order pour exclure les commandes fournisseur

  1. Problème
    - La fonction `auto_create_invoice_for_order` essaie de créer une facture
      pour TOUTES les commandes, y compris les commandes fournisseur
    - Les commandes fournisseur n'ont pas de customer_id, ce qui cause l'erreur
      "null value in column customer_id violates not-null constraint"

  2. Solution
    - Ne créer une facture automatique QUE pour les commandes client
    - Vérifier que order_type est 'customer' ou 'sales'
    - Vérifier que customer_id n'est pas NULL

  3. Types de commandes
    - 'customer' ou 'sales' : Commandes client → FACTURE OUI
    - 'supplier' ou 'purchase' : Commandes fournisseur → FACTURE NON

  4. Sécurité
    - Amélioration de la logique métier
    - Aucun impact sur les policies RLS existantes
*/

-- ============================================================================
-- CORRIGER LA FONCTION AUTO_CREATE_INVOICE_FOR_ORDER
-- ============================================================================
CREATE OR REPLACE FUNCTION auto_create_invoice_for_order()
RETURNS TRIGGER AS $$
DECLARE
  v_invoice_id uuid;
  v_invoice_number text;
  v_due_date date;
  v_payment_days int := 30;
  v_should_create_invoice boolean := false;
BEGIN
  -- Déterminer si on doit créer une facture
  IF TG_OP = 'INSERT' THEN
    -- Sur INSERT: créer si le statut initial nécessite une facture
    v_should_create_invoice := NEW.status IN ('confirmed', 'processing', 'shipped', 'delivered');
  ELSIF TG_OP = 'UPDATE' THEN
    -- Sur UPDATE: créer si on passe d'un statut sans facture à un statut avec facture
    v_should_create_invoice := NEW.status IN ('confirmed', 'processing', 'shipped', 'delivered')
                               AND (OLD.status IS NULL OR OLD.status NOT IN ('confirmed', 'processing', 'shipped', 'delivered'));
  END IF;

  -- ============================================================================
  -- VÉRIFICATION CRITIQUE: NE PAS CRÉER DE FACTURE POUR LES COMMANDES FOURNISSEUR
  -- ============================================================================
  -- Les commandes fournisseur (order_type = 'supplier' ou 'purchase') n'ont pas de customer_id
  -- Seules les commandes client (order_type = 'customer' ou 'sales') doivent générer des factures
  
  IF v_should_create_invoice 
     AND NEW.order_type IN ('customer', 'sales')  -- FILTRE: Uniquement commandes client
     AND NEW.customer_id IS NOT NULL              -- SÉCURITÉ: customer_id doit exister
     AND NOT EXISTS (SELECT 1 FROM invoices WHERE order_id = NEW.id) THEN
    
    -- Générer le numéro de facture unique
    SELECT 'INV-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD((
      SELECT COUNT(*) + 1
      FROM invoices
      WHERE company_id = NEW.company_id
      AND DATE(created_at) = CURRENT_DATE
    )::text, 4, '0')
    INTO v_invoice_number;

    -- Calculer la date d'échéance
    v_due_date := CURRENT_DATE + INTERVAL '1 day' * v_payment_days;

    -- Créer la facture
    INSERT INTO invoices (
      company_id,
      customer_id,
      invoice_number,
      title,
      description,
      issue_date,
      due_date,
      status,
      currency,
      subtotal,
      tax_amount,
      discount_amount,
      total_amount,
      amount_paid,
      amount_due,
      notes,
      payment_method,
      order_id,
      created_by,
      created_at,
      updated_at
    )
    VALUES (
      NEW.company_id,
      NEW.customer_id,
      v_invoice_number,
      COALESCE(NEW.title, 'Facture - ' || NEW.order_number),
      NEW.description,
      CURRENT_DATE,
      v_due_date,
      'draft',
      NEW.currency,
      NEW.subtotal,
      NEW.tax_amount,
      NEW.discount_amount,
      NEW.total_amount,
      0,
      NEW.total_amount,
      NEW.notes,
      NEW.payment_method,
      NEW.id,
      NEW.created_by,
      NOW(),
      NOW()
    )
    RETURNING id INTO v_invoice_id;

    -- Copier les items de la commande vers la facture
    INSERT INTO invoice_items (
      invoice_id,
      product_id,
      name,
      description,
      quantity,
      unit_price,
      tax_rate,
      discount_rate,
      order_index,
      created_at,
      updated_at
    )
    SELECT
      v_invoice_id,
      oi.product_id,
      oi.name,
      oi.description,
      oi.quantity,
      oi.unit_price,
      COALESCE(oi.tax_rate, 0),
      COALESCE(oi.discount_rate, 0),
      oi.order_index,
      NOW(),
      NOW()
    FROM order_items oi
    WHERE oi.order_id = NEW.id;

    -- Mettre à jour la commande avec l'invoice_id
    UPDATE orders
    SET invoice_id = v_invoice_id
    WHERE id = NEW.id;

  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Les triggers existent déjà, ils utiliseront automatiquement la nouvelle version de la fonction
-- Pas besoin de les recréer
