/*
  # Correction du format de numérotation des factures

  1. Changement
    - Ancien format: INV-YYYYMMDD-XXXX (par jour)
    - Nouveau format: FAC-YYYYMM-XXXX (par mois)
    
  2. Logique
    - Compteur séquentiel par mois et par entreprise
    - Format: FAC-202602-0001, FAC-202602-0002, etc.
*/

-- ============================================================================
-- FONCTION CORRIGÉE: Format FAC-YYYYMM-XXXX
-- ============================================================================
CREATE OR REPLACE FUNCTION auto_create_invoice_for_order()
RETURNS TRIGGER AS $$
DECLARE
  v_invoice_id uuid;
  v_invoice_number text;
  v_due_date date;
  v_payment_days int := 30;
  v_should_create_invoice boolean := false;
  v_next_number int;
BEGIN
  -- Déterminer si on doit créer une facture
  IF TG_OP = 'INSERT' THEN
    v_should_create_invoice := NEW.status IN ('confirmed', 'processing', 'shipped', 'delivered');
  ELSIF TG_OP = 'UPDATE' THEN
    v_should_create_invoice := NEW.status IN ('confirmed', 'processing', 'shipped', 'delivered')
                               AND OLD.status NOT IN ('confirmed', 'processing', 'shipped', 'delivered');
  END IF;

  -- Créer la facture si nécessaire et si elle n'existe pas déjà
  IF v_should_create_invoice AND NOT EXISTS (SELECT 1 FROM invoices WHERE order_id = NEW.id) THEN
    
    -- Calculer le prochain numéro pour ce mois
    SELECT COALESCE(MAX(
      CASE 
        WHEN invoice_number ~ '^FAC-[0-9]{6}-[0-9]{4}$' THEN
          CAST(SUBSTRING(invoice_number FROM 12 FOR 4) AS INTEGER)
        ELSE 0
      END
    ), 0) + 1
    INTO v_next_number
    FROM invoices
    WHERE company_id = NEW.company_id
    AND invoice_number LIKE 'FAC-' || TO_CHAR(NOW(), 'YYYYMM') || '-%';

    -- Générer le numéro de facture au format FAC-YYYYMM-XXXX
    v_invoice_number := 'FAC-' || TO_CHAR(NOW(), 'YYYYMM') || '-' || LPAD(v_next_number::text, 4, '0');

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

-- Les triggers existants utilisent déjà cette fonction
