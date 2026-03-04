/*
  # Correction complète de la création automatique de facture

  1. Problème identifié
    - Le trigger précédent ne se déclenchait que sur UPDATE (modification)
    - Si une commande est créée directement avec status 'delivered', pas de facture créée
    
  2. Solution
    - Ajouter un trigger sur INSERT pour gérer les commandes créées avec un statut final
    - Garder le trigger sur UPDATE pour les changements de statut
    - Toujours vérifier qu'une facture n'existe pas déjà
    
  3. Statuts déclencheurs
    - confirmed, processing, shipped, delivered
*/

-- ============================================================================
-- FONCTION: CRÉER UNE FACTURE AUTOMATIQUEMENT (INSERT ET UPDATE)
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
                               AND OLD.status NOT IN ('confirmed', 'processing', 'shipped', 'delivered');
  END IF;

  -- Créer la facture si nécessaire et si elle n'existe pas déjà
  IF v_should_create_invoice AND NOT EXISTS (SELECT 1 FROM invoices WHERE order_id = NEW.id) THEN
    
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

-- Supprimer les anciens triggers
DROP TRIGGER IF EXISTS order_confirmed_create_invoice ON orders;
DROP TRIGGER IF EXISTS order_insert_create_invoice ON orders;

-- Créer le trigger pour INSERT (nouvelle commande)
CREATE TRIGGER order_insert_create_invoice
  AFTER INSERT ON orders
  FOR EACH ROW
  EXECUTE FUNCTION auto_create_invoice_for_order();

-- Créer le trigger pour UPDATE (changement de statut)
CREATE TRIGGER order_update_create_invoice
  AFTER UPDATE ON orders
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION auto_create_invoice_for_order();
