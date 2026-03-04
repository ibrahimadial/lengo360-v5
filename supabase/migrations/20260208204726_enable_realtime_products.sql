/*
  # Activer Realtime sur la table products

  1. Changes
    - Active Realtime sur la table `products` pour permettre la mise à jour en temps réel des devis
    - Permet aux clients de voir immédiatement les modifications des services/produits dans l'aperçu PDF des devis
  
  2. Sécurité
    - Utilise les politiques RLS existantes pour contrôler l'accès aux données
    - Seules les modifications autorisées sont diffusées aux utilisateurs concernés
*/

-- Activer Realtime sur la table products
ALTER PUBLICATION supabase_realtime ADD TABLE products;
