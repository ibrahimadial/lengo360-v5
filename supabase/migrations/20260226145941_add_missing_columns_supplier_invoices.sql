/*
  # Add Missing Columns to Supplier Invoices

  1. Changes
    - Add subtotal, tax_amount, payment_status columns to supplier_invoices
    - Calculate subtotal and tax_amount from existing data

  2. Security
    - No changes to RLS policies
*/

-- Add missing columns
DO $$
BEGIN
  -- Add subtotal column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'supplier_invoices' AND column_name = 'subtotal'
  ) THEN
    ALTER TABLE supplier_invoices ADD COLUMN subtotal numeric(15,2) DEFAULT 0;
  END IF;

  -- Add tax_amount column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'supplier_invoices' AND column_name = 'tax_amount'
  ) THEN
    ALTER TABLE supplier_invoices ADD COLUMN tax_amount numeric(15,2) DEFAULT 0;
  END IF;

  -- Add payment_status column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'supplier_invoices' AND column_name = 'payment_status'
  ) THEN
    ALTER TABLE supplier_invoices ADD COLUMN payment_status text DEFAULT 'unpaid';
  END IF;
END $$;

-- Calculate subtotal from total_amount for existing records
UPDATE supplier_invoices
SET subtotal = total_amount
WHERE subtotal = 0 AND total_amount > 0;

-- Set payment_status based on amount_paid
UPDATE supplier_invoices
SET payment_status = CASE
  WHEN amount_paid >= total_amount THEN 'paid'
  WHEN amount_paid > 0 THEN 'partially_paid'
  ELSE 'unpaid'
END
WHERE payment_status IS NULL OR payment_status = 'unpaid';

-- Add constraint for payment_status
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'supplier_invoices_payment_status_check'
  ) THEN
    ALTER TABLE supplier_invoices
    ADD CONSTRAINT supplier_invoices_payment_status_check
    CHECK (payment_status IN ('unpaid', 'partially_paid', 'paid'));
  END IF;
END $$;
