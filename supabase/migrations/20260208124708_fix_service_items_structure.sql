/*
  # Fix Service Items Structure

  1. Problem
    - The `service_items` table structure doesn't match the original migration
    - Missing `unit_cost` and `total_cost` columns
    - Has `unit_price` instead which conflicts with the application code

  2. Solution
    - Add missing `unit_cost` and `total_cost` columns if they don't exist
    - Migrate data from `unit_price` to `unit_cost` if needed
    - Ensure all columns match the application expectations

  3. Impact
    - Ensures consistency between database schema and application code
    - Fixes composed products/services functionality
*/

-- Add unit_cost column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'service_items' AND column_name = 'unit_cost'
  ) THEN
    ALTER TABLE service_items ADD COLUMN unit_cost numeric(15,2) NOT NULL DEFAULT 0 CHECK (unit_cost >= 0);
  END IF;
END $$;

-- Add total_cost column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'service_items' AND column_name = 'total_cost'
  ) THEN
    ALTER TABLE service_items ADD COLUMN total_cost numeric(15,2) NOT NULL DEFAULT 0 CHECK (total_cost >= 0);
  END IF;
END $$;

-- Migrate data from unit_price to unit_cost if unit_price column exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'service_items' AND column_name = 'unit_price'
  ) THEN
    -- Copy data from unit_price to unit_cost
    UPDATE service_items
    SET
      unit_cost = unit_price,
      total_cost = quantity * unit_price,
      updated_at = now()
    WHERE unit_cost = 0; -- Only update if not already set
    
    -- Drop the old unit_price column
    ALTER TABLE service_items DROP COLUMN IF EXISTS unit_price;
  END IF;
END $$;

-- Add company_id if it doesn't exist (for RLS)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'service_items' AND column_name = 'company_id'
  ) THEN
    ALTER TABLE service_items ADD COLUMN company_id uuid REFERENCES companies(id) ON DELETE CASCADE;
    
    -- Populate company_id from the service's product
    UPDATE service_items si
    SET company_id = p.company_id
    FROM products p
    WHERE si.service_id = p.id AND si.company_id IS NULL;
    
    -- Make it NOT NULL after populating
    ALTER TABLE service_items ALTER COLUMN company_id SET NOT NULL;
  END IF;
END $$;

-- Add comment for clarity
COMMENT ON COLUMN service_items.unit_cost IS 'Unit price (sales price, not cost price) of the component product';
COMMENT ON COLUMN service_items.total_cost IS 'Total cost = quantity × unit_cost';
