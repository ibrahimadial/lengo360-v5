/*
  # Désactiver la conversion automatique devis -> facture
  
  1. Changement
    - Désactiver le trigger automatique quote_signed_create_invoice
    - Créer une fonction manuelle convert_quote_to_invoice() pour la conversion sur demande
    - Le devis restera en statut 'signed' jusqu'à ce qu'on clique sur "Transformer en Facture"
  
  2. Nouvelle fonction
    - convert_quote_to_invoice(quote_id UUID) - À appeler manuellement depuis l'interface
*/

-- Désactiver le trigger automatique
DROP TRIGGER IF EXISTS quote_signed_create_invoice ON quotes;

-- Créer une fonction pour la conversion manuelle
CREATE OR REPLACE FUNCTION convert_quote_to_invoice(p_quote_id uuid)
RETURNS uuid AS $$
DECLARE
  v_invoice_id uuid;
  v_invoice_number text;
  v_due_date date;
  v_payment_days int;
  v_quote record;
BEGIN
  -- Récupérer le devis
  SELECT * INTO v_quote FROM quotes WHERE id = p_quote_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Devis non trouvé';
  END IF;
  
  -- Vérifier si le devis est signé
  IF v_quote.status != 'signed' THEN
    RAISE EXCEPTION 'Le devis doit être signé avant d''être converti en facture';
  END IF;
  
  -- Vérifier si une facture existe déjà pour ce devis
  IF EXISTS (SELECT 1 FROM invoices WHERE quote_id = p_quote_id) THEN
    RAISE EXCEPTION 'Une facture existe déjà pour ce devis';
  END IF;

  -- Générer le numéro de facture
  SELECT 'INV-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD((
    SELECT COUNT(*) + 1
    FROM invoices
    WHERE company_id = v_quote.company_id
    AND DATE(created_at) = CURRENT_DATE
  )::text, 4, '0')
  INTO v_invoice_number;

  -- Calculer la date d'échéance basée sur les termes de paiement
  v_payment_days := COALESCE(
    (regexp_match(v_quote.payment_terms, '(\d+)'))[1]::int,
    30
  );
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
    balance_due,
    notes,
    terms_conditions,
    payment_method,
    payment_terms,
    quote_id,
    created_by,
    created_at,
    updated_at
  )
  VALUES (
    v_quote.company_id,
    v_quote.customer_id,
    v_invoice_number,
    COALESCE(v_quote.title, 'Facture - ' || v_invoice_number),
    v_quote.description,
    CURRENT_DATE,
    v_due_date,
    'draft',
    v_quote.currency,
    v_quote.subtotal,
    v_quote.tax_amount,
    v_quote.discount_amount,
    v_quote.total_amount,
    0,
    v_quote.total_amount,
    v_quote.notes,
    v_quote.terms_conditions,
    v_quote.payment_method,
    v_quote.payment_terms,
    v_quote.id,
    v_quote.created_by,
    NOW(),
    NOW()
  )
  RETURNING id INTO v_invoice_id;

  -- Copier les items du devis vers la facture
  INSERT INTO invoice_items (
    invoice_id,
    product_id,
    item_type,
    name,
    description,
    quantity,
    unit_price,
    tax_rate,
    discount_rate,
    total,
    amount,
    order_index,
    created_at
  )
  SELECT
    v_invoice_id,
    product_id,
    item_type,
    name,
    description,
    quantity,
    unit_price,
    tax_rate,
    discount_rate,
    total,
    amount,
    order_index,
    NOW()
  FROM quote_items
  WHERE quote_id = p_quote_id;
  
  -- Mettre à jour le devis pour indiquer qu'il a été facturé
  UPDATE quotes
  SET 
    invoiced_date = CURRENT_DATE,
    updated_at = NOW()
  WHERE id = p_quote_id;

  RETURN v_invoice_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Accorder les permissions nécessaires
GRANT EXECUTE ON FUNCTION convert_quote_to_invoice(uuid) TO authenticated;
