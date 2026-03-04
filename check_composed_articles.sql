-- Vérifier les articles composés et leurs composants
SELECT 
  p.id,
  p.name,
  p.code,
  p.type,
  p.is_composed,
  p.cost_price,
  p.unit_price,
  p.unit_price - p.cost_price as marge_actuelle,
  COUNT(si.id) as nombre_composants
FROM products p
LEFT JOIN service_items si ON si.service_id = p.id
WHERE p.is_composed = true
GROUP BY p.id, p.name, p.code, p.type, p.is_composed, p.cost_price, p.unit_price
ORDER BY p.created_at DESC;
