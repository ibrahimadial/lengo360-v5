/*
  # Add Composed Products System

  1. Changes to existing tables
    - Add `is_composed` column to products table to distinguish between simple and composed items

  2. New Tables
    - `service_items` (or component_items)
      - Stores the products/articles that compose a service or product
      - Links composed items to their component products with quantities

  3. Security
    - Enable RLS on service_items table
    - Add policies for authenticated users to manage their company's component items
*/

-- Add is_composed column to products table
ALTER TABLE products ADD COLUMN IF NOT EXISTS is_composed boolean DEFAULT false NOT NULL;

-- Add comment for clarity
COMMENT ON COLUMN products.is_composed IS 'Indicates if this product/service is composed of other products';

-- Create service_items table (for composed products/services)
CREATE TABLE IF NOT EXISTS service_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id uuid REFERENCES products(id) ON DELETE CASCADE NOT NULL,
  product_id uuid REFERENCES products(id) ON DELETE CASCADE NOT NULL,
  quantity numeric(15,4) NOT NULL CHECK (quantity > 0),
  unit_cost numeric(15,2) NOT NULL CHECK (unit_cost >= 0),
  total_cost numeric(15,2) NOT NULL CHECK (total_cost >= 0),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_service_items_service_id ON service_items(service_id);
CREATE INDEX IF NOT EXISTS idx_service_items_product_id ON service_items(product_id);
CREATE INDEX IF NOT EXISTS idx_products_is_composed ON products(is_composed);

-- Enable RLS
ALTER TABLE service_items ENABLE ROW LEVEL SECURITY;

-- RLS Policies for service_items
CREATE POLICY "Users can view their company's service items"
  ON service_items
  FOR SELECT
  TO authenticated
  USING (
    service_id IN (
      SELECT id FROM products WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can create service items for their company"
  ON service_items
  FOR INSERT
  TO authenticated
  WITH CHECK (
    service_id IN (
      SELECT id FROM products WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can update their company's service items"
  ON service_items
  FOR UPDATE
  TO authenticated
  USING (
    service_id IN (
      SELECT id FROM products WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  )
  WITH CHECK (
    service_id IN (
      SELECT id FROM products WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can delete their company's service items"
  ON service_items
  FOR DELETE
  TO authenticated
  USING (
    service_id IN (
      SELECT id FROM products WHERE company_id IN (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Add updated_at trigger for service_items
CREATE OR REPLACE FUNCTION update_service_items_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_service_items_updated_at
  BEFORE UPDATE ON service_items
  FOR EACH ROW
  EXECUTE FUNCTION update_service_items_updated_at();
