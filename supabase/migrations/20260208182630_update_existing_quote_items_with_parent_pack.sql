/*
  # Update existing quote items with parent pack information

  1. Purpose
    - Retroactively add parent_product_name to existing quote items
    - Detect items that belong to composed products/services
    
  2. Logic
    - Find products/services that are composed (is_composed = true)
    - Match quote items with service_items to identify pack membership
    - Update parent_product_id and parent_product_name
*/

-- Update quote items that match service items (belong to a pack)
DO $$
DECLARE
  quote_item_record RECORD;
  service_item_record RECORD;
  parent_product RECORD;
BEGIN
  -- Loop through all quote items
  FOR quote_item_record IN 
    SELECT qi.id, qi.name, qi.item_type
    FROM quote_items qi
    WHERE qi.parent_product_id IS NULL
  LOOP
    -- Check if this item matches a service_item (component of a pack)
    FOR service_item_record IN
      SELECT si.service_id, si.product_id, p.name as product_name
      FROM service_items si
      JOIN products p ON p.id = si.product_id
      WHERE p.name = quote_item_record.name
      LIMIT 1
    LOOP
      -- Get the parent product/service (the pack)
      SELECT id, name, is_composed
      INTO parent_product
      FROM products
      WHERE id = service_item_record.service_id
        AND is_composed = true
      LIMIT 1;
      
      -- If we found a parent pack, update the quote item
      IF parent_product.id IS NOT NULL THEN
        UPDATE quote_items
        SET 
          parent_product_id = parent_product.id,
          parent_product_name = parent_product.name
        WHERE id = quote_item_record.id;
        
        RAISE NOTICE 'Updated item % with parent pack %', quote_item_record.name, parent_product.name;
      END IF;
    END LOOP;
  END LOOP;
END $$;
