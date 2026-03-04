/*
  # Fix Supplier Invoice Items Missing Columns

  1. Changes
    - Add missing columns: tax_rate, tax_amount, discount_rate, discount_amount, total_amount
    - Migrate existing data from 'total' to 'total_amount'
    - Keep 'total' column for backwards compatibility

  2. Security
    - No changes to RLS policies
*/

-- Add missing columns if they don't exist
DO $$
BEGIN
  -- Add tax_rate column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'supplier_invoice_items' AND column_name = 'tax_rate'
  ) THEN
    ALTER TABLE supplier_invoice_items ADD COLUMN tax_rate numeric(5,2) DEFAULT 0;
  END IF;

  -- Add tax_amount column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'supplier_invoice_items' AND column_name = 'tax_amount'
  ) THEN
    ALTER TABLE supplier_invoice_items ADD COLUMN tax_amount numeric(15,2) DEFAULT 0;
  END IF;

  -- Add discount_rate column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'supplier_invoice_items' AND column_name = 'discount_rate'
  ) THEN
    ALTER TABLE supplier_invoice_items ADD COLUMN discount_rate numeric(5,2) DEFAULT 0;
  END IF;

  -- Add discount_amount column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'supplier_invoice_items' AND column_name = 'discount_amount'
  ) THEN
    ALTER TABLE supplier_invoice_items ADD COLUMN discount_amount numeric(15,2) DEFAULT 0;
  END IF;

  -- Add total_amount column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'supplier_invoice_items' AND column_name = 'total_amount'
  ) THEN
    ALTER TABLE supplier_invoice_items ADD COLUMN total_amount numeric(15,2);
  END IF;
END $$;

-- Migrate data from 'total' to 'total_amount' if total_amount is null
UPDATE supplier_invoice_items
SET total_amount = total
WHERE total_amount IS NULL AND total IS NOT NULL;

-- Set default value for total_amount
ALTER TABLE supplier_invoice_items ALTER COLUMN total_amount SET DEFAULT 0;

-- Make total_amount NOT NULL after migration
ALTER TABLE supplier_invoice_items ALTER COLUMN total_amount SET NOT NULL;
