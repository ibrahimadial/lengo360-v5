/*
  # Standardiser les valeurs de payment_terms
  
  1. Changes
    - Standardiser les valeurs de payment_terms dans quotes et invoices
    - Remplacer les variations par les valeurs standards
  
  2. Valeurs standards
    - "A réception" (au lieu de "À réception", "A reception", etc.)
    - "7 jours"
    - "15 jours"
    - "30 jours"
    - "45 jours"
    - "60 jours"
    - "90 jours"
*/

-- Standardiser les valeurs dans la table quotes
UPDATE quotes
SET payment_terms = CASE
  WHEN payment_terms ILIKE '%réception%' OR payment_terms ILIKE '%reception%' THEN 'A réception'
  WHEN payment_terms ILIKE '%7%' THEN '7 jours'
  WHEN payment_terms ILIKE '%15%' THEN '15 jours'
  WHEN payment_terms ILIKE '%30%' THEN '30 jours'
  WHEN payment_terms ILIKE '%45%' THEN '45 jours'
  WHEN payment_terms ILIKE '%60%' THEN '60 jours'
  WHEN payment_terms ILIKE '%90%' THEN '90 jours'
  ELSE '30 jours'
END
WHERE payment_terms IS NOT NULL AND payment_terms != '';

-- Standardiser les valeurs dans la table invoices
UPDATE invoices
SET payment_terms = CASE
  WHEN payment_terms ILIKE '%réception%' OR payment_terms ILIKE '%reception%' THEN 'A réception'
  WHEN payment_terms ILIKE '%7%' THEN '7 jours'
  WHEN payment_terms ILIKE '%15%' THEN '15 jours'
  WHEN payment_terms ILIKE '%30%' THEN '30 jours'
  WHEN payment_terms ILIKE '%45%' THEN '45 jours'
  WHEN payment_terms ILIKE '%60%' THEN '60 jours'
  WHEN payment_terms ILIKE '%90%' THEN '90 jours'
  ELSE '30 jours'
END
WHERE payment_terms IS NOT NULL AND payment_terms != '';
