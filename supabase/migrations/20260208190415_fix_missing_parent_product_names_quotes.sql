/*
  # Corriger les parent_product_name manquants dans quote_items

  1. Problème
    - Les quote_items ont parent_product_id mais pas parent_product_name
    - Le PDF ne peut pas afficher le nom du pack

  2. Solution
    - Remplir parent_product_name depuis la table products
    - Pour tous les quote_items qui ont un parent_product_id
*/

-- Mettre à jour tous les quote_items qui ont un parent_product_id mais pas de parent_product_name
UPDATE quote_items
SET parent_product_name = p.name
FROM products p
WHERE quote_items.parent_product_id = p.id
  AND quote_items.parent_product_id IS NOT NULL
  AND (quote_items.parent_product_name IS NULL OR quote_items.parent_product_name = '');