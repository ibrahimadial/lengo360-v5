/*
  # Add parent product tracking to quote items

  1. Changes
    - Add `parent_product_id` column to track the parent pack/package
    - Add `parent_product_name` column to store the pack name for PDF generation

  2. Purpose
    - Allow quote items to reference their parent composed product (Pack/Forfait)
    - Enable display of pack name in PDF quotes
*/

-- Add parent_product_id column to track composed products
ALTER TABLE quote_items
ADD COLUMN IF NOT EXISTS parent_product_id uuid REFERENCES products(id) ON DELETE SET NULL;

-- Add parent_product_name for easy access without joins
ALTER TABLE quote_items
ADD COLUMN IF NOT EXISTS parent_product_name text;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_quote_items_parent_product_id
ON quote_items(parent_product_id);

-- Add comment for documentation
COMMENT ON COLUMN quote_items.parent_product_id IS 'ID du pack/forfait parent si cet item fait partie d''un produit composé';
COMMENT ON COLUMN quote_items.parent_product_name IS 'Nom du pack/forfait parent pour affichage dans le PDF';
