/*
  # Ajouter la catégorie de client pour différencier clients réguliers et clients de passage

  1. Changements
    - Ajoute la colonne `customer_category` à la table customers
    - Valeurs possibles: 'regular' (client enregistré dans Tiers) et 'walk_in' (client de passage POS)
    - Par défaut 'regular' pour les clients existants
    - Les clients de passage ne pollueront pas la liste des clients de l'entreprise

  2. Sécurité
    - Les politiques RLS existantes continuent de fonctionner
    - Les clients de passage sont liés à l'entreprise mais marqués comme temporaires
*/

-- Ajouter la colonne customer_category
ALTER TABLE customers
ADD COLUMN IF NOT EXISTS customer_category text DEFAULT 'regular'
CHECK (customer_category IN ('regular', 'walk_in'));

-- Créer un index pour améliorer les performances des requêtes filtrées
CREATE INDEX IF NOT EXISTS idx_customers_category ON customers(company_id, customer_category);

-- Ajouter un commentaire explicatif
COMMENT ON COLUMN customers.customer_category IS 'Catégorie du client: regular (client régulier enregistré dans Tiers) ou walk_in (client de passage du POS)';

-- Mettre à jour tous les clients existants comme 'regular'
UPDATE customers
SET customer_category = 'regular'
WHERE customer_category IS NULL;

-- Mettre à jour les clients "Client de passage" existants comme 'walk_in'
UPDATE customers
SET customer_category = 'walk_in'
WHERE name = 'Client de passage' OR email = 'client.passage@pos.local';