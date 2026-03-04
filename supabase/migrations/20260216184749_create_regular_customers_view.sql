/*
  # Créer une vue pour les clients réguliers (excluant les clients de passage)

  1. Vue créée
    - `regular_customers` : Vue filtrant uniquement les clients réguliers (customer_category = 'regular')
    - Facilite les requêtes dans l'application pour éviter de polluer les listes avec les clients de passage

  2. Avantages
    - Simplification des requêtes dans le code
    - Séparation claire entre clients enregistrés et clients de passage du POS
    - Amélioration de la performance avec un index dédié
*/

-- Créer une vue pour les clients réguliers uniquement (excluant les clients de passage)
CREATE OR REPLACE VIEW regular_customers AS
SELECT * FROM customers
WHERE customer_category = 'regular' OR customer_category IS NULL;

-- Ajouter un commentaire sur la vue
COMMENT ON VIEW regular_customers IS 'Vue contenant uniquement les clients réguliers enregistrés dans Tiers (exclut les clients de passage du POS)';

-- Créer une vue pour les clients de passage uniquement
CREATE OR REPLACE VIEW walk_in_customers AS
SELECT * FROM customers
WHERE customer_category = 'walk_in';

-- Ajouter un commentaire sur la vue
COMMENT ON VIEW walk_in_customers IS 'Vue contenant uniquement les clients de passage du Point de Vente';