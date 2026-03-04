/*
  # Correction du type de l'entrepôt Hafia

  1. Modifications
    - Correction du type de "Hafia" de 'store' vers 'warehouse'
    - Désactivation du POS pour cet entrepôt
  
  2. Raison
    - Hafia est un entrepôt classique et non une boutique point de vente
    - Le filtre par type doit permettre de le voir dans "Gestion des Entrepôts"
*/

-- Corriger le type de l'entrepôt Hafia
UPDATE warehouses
SET 
  type = 'warehouse',
  pos_enabled = false,
  updated_at = now()
WHERE name = 'Hafia' AND type = 'store';
