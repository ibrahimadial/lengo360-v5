/*
  # Correction des articles composés existants
  
  1. Problème
    - Les articles composés créés avant la correction ont unit_price = cost_price
    - Résultat : marge = 0
    - Pas de référence (code = NULL)
  
  2. Solution
    - Ajouter 25% de marge aux articles composés existants où unit_price = cost_price
    - Générer des références automatiques pour les articles sans code
*/

-- Corriger les articles composés sans marge (unit_price = cost_price)
UPDATE products
SET 
  unit_price = cost_price * 1.25,  -- Ajouter 25% de marge
  updated_at = NOW()
WHERE is_composed = true
  AND unit_price = cost_price
  AND cost_price > 0;

-- Générer des références automatiques pour les articles composés sans code
UPDATE products
SET 
  code = type || '-' || SUBSTRING(id::text, 1, 8),
  updated_at = NOW()
WHERE is_composed = true
  AND (code IS NULL OR code = '');

-- Log des modifications
DO $$
DECLARE
  updated_count integer;
BEGIN
  SELECT COUNT(*) INTO updated_count
  FROM products
  WHERE is_composed = true;
  
  RAISE NOTICE 'Articles composés corrigés : %', updated_count;
END $$;
