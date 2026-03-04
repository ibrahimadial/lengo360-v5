/*
  # Réparer les quote_items existants - parent_product_id manquant

  1. Problème
    - Les quote_items existants n'ont pas de parent_product_id rempli
    - Même s'ils ont parent_product_name, le parent_product_id est NULL
    - Cela empêche l'affichage du titre du pack dans le PDF

  2. Solution
    - Remplir parent_product_id en recherchant le produit par son nom (parent_product_name)
    - Cela permet de retrouver le lien avec le produit parent

  3. Sécurité
    - Opération de réparation, n'affecte que les données existantes
*/

-- Mettre à jour les quote_items qui ont un parent_product_name mais pas de parent_product_id
UPDATE quote_items qi
SET parent_product_id = p.id
FROM products p,
     quotes q
WHERE qi.quote_id = q.id
  AND qi.parent_product_name IS NOT NULL
  AND qi.parent_product_name != ''
  AND qi.parent_product_id IS NULL
  AND p.company_id = q.company_id
  AND p.name = qi.parent_product_name
  AND p.is_composed = true;
