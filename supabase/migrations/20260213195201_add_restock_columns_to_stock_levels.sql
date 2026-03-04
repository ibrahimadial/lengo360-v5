/*
  # Ajout des colonnes de réapprovisionnement

  1. Modifications
    - Ajout de `min_quantity` : Quantité minimale en stock
    - Ajout de `reorder_point` : Point de réapprovisionnement
    - Ajout de `reorder_quantity` : Quantité de réapprovisionnement recommandée
    
  2. Valeurs par défaut
    - min_quantity : 5 unités
    - reorder_point : 10 unités  
    - reorder_quantity : 20 unités
*/

-- Ajouter les colonnes de réapprovisionnement
ALTER TABLE stock_levels
ADD COLUMN IF NOT EXISTS min_quantity numeric DEFAULT 5,
ADD COLUMN IF NOT EXISTS reorder_point numeric DEFAULT 10,
ADD COLUMN IF NOT EXISTS reorder_quantity numeric DEFAULT 20;

-- Mettre à jour les valeurs existantes avec des valeurs par défaut
UPDATE stock_levels
SET 
  min_quantity = COALESCE(min_quantity, 5),
  reorder_point = COALESCE(reorder_point, 10),
  reorder_quantity = COALESCE(reorder_quantity, 20)
WHERE min_quantity IS NULL 
   OR reorder_point IS NULL 
   OR reorder_quantity IS NULL;

-- Créer un index pour améliorer les performances des requêtes de réapprovisionnement
CREATE INDEX IF NOT EXISTS idx_stock_levels_reorder 
ON stock_levels(company_id, quantity, reorder_point) 
WHERE quantity <= reorder_point;
