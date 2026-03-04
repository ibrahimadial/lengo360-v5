/*
  # Fix Supplier Invoice Items Column Name

  1. Changes
    - Rename `invoice_id` to `supplier_invoice_id` in supplier_invoice_items if it exists
    - Update all existing triggers that reference this column

  2. Security
    - No changes to RLS policies
*/

-- Check if invoice_id column exists and rename it
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'supplier_invoice_items'
    AND column_name = 'invoice_id'
  ) THEN
    ALTER TABLE supplier_invoice_items
    RENAME COLUMN invoice_id TO supplier_invoice_id;
  END IF;
END $$;

-- Recreate the trigger function with correct column name
CREATE OR REPLACE FUNCTION create_supplier_invoice_from_order()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_invoice_id uuid;
  v_invoice_number text;
  v_subtotal numeric;
  v_tax_amount numeric;
  v_total_amount numeric;
BEGIN
  -- Only create invoice for supplier orders (order_type = 'purchase')
  IF NEW.order_type = 'purchase' AND NEW.supplier_id IS NOT NULL THEN

    -- Calculate totals from order items
    SELECT
      COALESCE(SUM(quantity * unit_price), 0),
      COALESCE(SUM(quantity * unit_price * COALESCE(tax_rate, 0) / 100), 0)
    INTO v_subtotal, v_tax_amount
    FROM order_items
    WHERE order_id = NEW.id;

    v_total_amount := v_subtotal + v_tax_amount;

    -- Generate invoice number
    v_invoice_number := 'FS-' || TO_CHAR(NOW(), 'YYYYMM') || '-' || LPAD(
      (
        SELECT COALESCE(MAX(CAST(SPLIT_PART(invoice_number, '-', 3) AS INTEGER)), 0) + 1
        FROM supplier_invoices
        WHERE company_id = NEW.company_id
        AND invoice_number LIKE 'FS-' || TO_CHAR(NOW(), 'YYYYMM') || '-%'
      )::text,
      4,
      '0'
    );

    -- Create the supplier invoice
    INSERT INTO supplier_invoices (
      company_id,
      supplier_id,
      order_id,
      invoice_number,
      invoice_date,
      due_date,
      title,
      subtotal,
      tax_amount,
      total_amount,
      amount_paid,
      amount_due,
      status,
      payment_status,
      currency,
      notes,
      created_at
    ) VALUES (
      NEW.company_id,
      NEW.supplier_id,
      NEW.id,
      v_invoice_number,
      COALESCE(NEW.delivery_date, CURRENT_DATE),
      COALESCE(NEW.delivery_date, CURRENT_DATE) + INTERVAL '30 days',
      'Facture pour commande ' || NEW.order_number,
      v_subtotal,
      v_tax_amount,
      v_total_amount,
      0,
      v_total_amount,
      'pending',
      'unpaid',
      NEW.currency,
      'Facture générée automatiquement à partir de la commande fournisseur ' || NEW.order_number,
      NOW()
    )
    RETURNING id INTO v_invoice_id;

    -- Copy order items to invoice items with correct column name
    INSERT INTO supplier_invoice_items (
      supplier_invoice_id,
      product_id,
      description,
      quantity,
      unit_price,
      tax_rate,
      tax_amount,
      discount_rate,
      discount_amount,
      total_amount,
      created_at
    )
    SELECT
      v_invoice_id,
      oi.product_id,
      COALESCE(oi.name || ' - ' || oi.description, oi.name, oi.description),
      oi.quantity,
      oi.unit_price,
      COALESCE(oi.tax_rate, 0),
      oi.quantity * oi.unit_price * COALESCE(oi.tax_rate, 0) / 100,
      COALESCE(oi.discount_rate, 0),
      oi.quantity * oi.unit_price * COALESCE(oi.discount_rate, 0) / 100,
      oi.quantity * oi.unit_price * (1 + COALESCE(oi.tax_rate, 0) / 100) * (1 - COALESCE(oi.discount_rate, 0) / 100),
      NOW()
    FROM order_items oi
    WHERE oi.order_id = NEW.id;

  END IF;

  RETURN NEW;
END;
$$;