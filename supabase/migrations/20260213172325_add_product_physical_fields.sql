/*
  # Add Physical Product Fields for Better Inventory Management

  1. Changes to `products` table
    - Add `weight` (numeric) - Product weight in kg
    - Add `length` (numeric) - Length in cm
    - Add `width` (numeric) - Width in cm
    - Add `height` (numeric) - Height in cm
    - Add `barcode` (text) - Barcode/EAN/SKU for scanning
    - Add `location` (text) - Physical location in warehouse (shelf/aisle)
    - Add `supplier_id` (uuid) - Default supplier reference
    - Add `default_warehouse_id` (uuid) - Default warehouse for this product
    - Add `low_stock_alert` (boolean) - Enable low stock alerts
    - Add `track_stock` (boolean) - Whether to track stock for this product

  2. Security
    - No RLS changes needed, existing policies cover these fields

  3. Important Notes
    - These fields help manage physical products until shipment
    - Barcode field enables scanning functionality
    - Location helps find products in warehouse
    - Stock alerts notify when inventory is low
*/

-- Add physical product fields
ALTER TABLE products
ADD COLUMN IF NOT EXISTS weight numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS length numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS width numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS height numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS barcode text,
ADD COLUMN IF NOT EXISTS location text,
ADD COLUMN IF NOT EXISTS supplier_id uuid REFERENCES suppliers(id),
ADD COLUMN IF NOT EXISTS default_warehouse_id uuid REFERENCES warehouses(id),
ADD COLUMN IF NOT EXISTS low_stock_alert boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS track_stock boolean DEFAULT true;

-- Add index on barcode for quick lookups
CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode) WHERE barcode IS NOT NULL;

-- Add index on supplier_id
CREATE INDEX IF NOT EXISTS idx_products_supplier_id ON products(supplier_id) WHERE supplier_id IS NOT NULL;

-- Add index on default_warehouse_id
CREATE INDEX IF NOT EXISTS idx_products_default_warehouse_id ON products(default_warehouse_id) WHERE default_warehouse_id IS NOT NULL;
