/*
  # Fix Orders table - Allow NULL customer_id for supplier orders

  1. Changes
    - Make customer_id nullable in orders table
    - Supplier orders don't need a customer_id
    - Internal (customer) orders require a customer_id

  2. Security
    - No RLS changes needed
    - Existing policies remain valid
*/

-- Modifier la contrainte NOT NULL de customer_id pour permettre null
-- (nécessaire pour les commandes fournisseur)
ALTER TABLE orders 
ALTER COLUMN customer_id DROP NOT NULL;

-- Ajouter une contrainte de validation:
-- Si order_type = 'internal', customer_id doit être renseigné
-- Si order_type = 'supplier', supplier_id doit être renseigné
ALTER TABLE orders DROP CONSTRAINT IF EXISTS check_order_entity;

ALTER TABLE orders ADD CONSTRAINT check_order_entity CHECK (
  (order_type = 'internal' AND customer_id IS NOT NULL) OR
  (order_type = 'supplier' AND supplier_id IS NOT NULL)
);
