/*
  # Corriger les devis existants avec des packs

  1. Problème
    - Les devis créés avant l'ajout du système de packs n'ont pas parent_product_id/name
    - Le PDF ne peut pas regrouper les items sous le nom du pack

  2. Solution
    - Identifier les devis qui contiennent tous les services d'un pack
    - Mettre à jour parent_product_id et parent_product_name
*/

-- Mettre à jour les items du Pack Hébergement
-- Ce pack contient: Email Pro 5 Go, Creation de site web, Hébergement web | Stellar
UPDATE quote_items
SET 
  parent_product_id = '8704fd53-48b5-41a3-85d9-5dbd68b0b4bf',
  parent_product_name = 'Pack Hébergement '
WHERE quote_id IN (
  -- Trouver les devis qui contiennent exactement les 3 services du pack
  SELECT qi.quote_id
  FROM quote_items qi
  WHERE qi.name IN ('Email Pro 5 Go', 'Creation de site web', 'Hébergement web | Stellar')
    AND qi.parent_product_id IS NULL
  GROUP BY qi.quote_id
  HAVING COUNT(DISTINCT qi.name) = 3
)
AND name IN ('Email Pro 5 Go', 'Creation de site web', 'Hébergement web | Stellar');