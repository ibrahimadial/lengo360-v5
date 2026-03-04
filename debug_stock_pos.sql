-- ============================================
-- Script de Diagnostic Stock POS
-- ============================================
-- À exécuter dans le SQL Editor de Supabase
-- Remplacez les valeurs entre guillemets par vos propres valeurs

-- ============================================
-- 1. ÉTAT ACTUEL DU STOCK
-- ============================================
-- Affiche le stock actuel de tous les produits avec leurs entrepôts

SELECT
  p.name AS produit,
  p.sku AS code,
  p.type,
  p.track_stock,
  sl.warehouse_id,
  w.name AS entrepot,
  w.type AS type_entrepot,
  sl.quantity AS stock_actuel,
  sl.updated_at AS derniere_maj,
  EXTRACT(EPOCH FROM (NOW() - sl.updated_at))/60 AS minutes_depuis_maj
FROM products p
LEFT JOIN stock_levels sl ON sl.product_id = p.id
LEFT JOIN warehouses w ON w.id = sl.warehouse_id
WHERE p.company_id = 'REMPLACER_PAR_VOTRE_COMPANY_ID'
AND p.is_active = true
ORDER BY p.name, w.name;

-- ============================================
-- 2. DERNIERS MOUVEMENTS DE STOCK
-- ============================================
-- Affiche les 20 derniers mouvements pour voir les ventes récentes

SELECT
  sm.created_at AS date_mouvement,
  p.name AS produit,
  sm.movement_type AS type,
  sm.quantity AS quantite,
  w.name AS entrepot,
  sm.reference_type AS reference,
  sm.notes
FROM stock_movements sm
JOIN products p ON p.id = sm.product_id
LEFT JOIN warehouses w ON w.id = sm.warehouse_id
WHERE sm.company_id = 'REMPLACER_PAR_VOTRE_COMPANY_ID'
ORDER BY sm.created_at DESC
LIMIT 20;

-- ============================================
-- 3. VÉRIFIER UN PRODUIT SPÉCIFIQUE
-- ============================================
-- Remplacez 'NOM_DU_PRODUIT' par le nom exact du produit à tester

SELECT
  p.name AS produit,
  p.id AS product_id,
  p.type,
  p.track_stock,
  sl.warehouse_id,
  w.name AS entrepot,
  w.type AS type_entrepot,
  sl.quantity AS stock_actuel,
  sl.reorder_level AS seuil_reappro,
  sl.updated_at AS derniere_maj,
  CASE
    WHEN sl.updated_at > NOW() - INTERVAL '1 minute' THEN '🔴 Moins de 1 min'
    WHEN sl.updated_at > NOW() - INTERVAL '5 minutes' THEN '🟠 Moins de 5 min'
    WHEN sl.updated_at > NOW() - INTERVAL '1 hour' THEN '🟡 Moins de 1h'
    ELSE '⚪ Plus de 1h'
  END AS fraicheur
FROM products p
LEFT JOIN stock_levels sl ON sl.product_id = p.id
LEFT JOIN warehouses w ON w.id = sl.warehouse_id
WHERE p.company_id = 'REMPLACER_PAR_VOTRE_COMPANY_ID'
AND p.name ILIKE '%NOM_DU_PRODUIT%'
ORDER BY sl.updated_at DESC;

-- ============================================
-- 4. HISTORIQUE COMPLET D'UN PRODUIT
-- ============================================
-- Voir tous les mouvements d'un produit spécifique

SELECT
  sm.created_at AS date,
  CASE
    WHEN sm.movement_type = 'in' THEN '⬆️ ENTRÉE'
    WHEN sm.movement_type = 'out' THEN '⬇️ SORTIE'
    WHEN sm.movement_type = 'adjustment' THEN '🔧 AJUSTEMENT'
    WHEN sm.movement_type = 'transfer' THEN '🔄 TRANSFERT'
    ELSE sm.movement_type
  END AS type_mouvement,
  sm.quantity AS quantite,
  w.name AS entrepot,
  sm.reference_type AS type_ref,
  sm.notes AS notes,
  -- Calculer le stock après ce mouvement (approximation)
  SUM(
    CASE
      WHEN sm.movement_type = 'in' THEN sm.quantity
      WHEN sm.movement_type = 'out' THEN -sm.quantity
      WHEN sm.movement_type = 'adjustment' THEN sm.quantity
      ELSE 0
    END
  ) OVER (PARTITION BY sm.product_id, sm.warehouse_id ORDER BY sm.created_at) AS stock_apres_mouvement
FROM stock_movements sm
JOIN products p ON p.id = sm.product_id
LEFT JOIN warehouses w ON w.id = sm.warehouse_id
WHERE sm.company_id = 'REMPLACER_PAR_VOTRE_COMPANY_ID'
AND p.name ILIKE '%NOM_DU_PRODUIT%'
ORDER BY sm.created_at DESC
LIMIT 50;

-- ============================================
-- 5. VENTES POS RÉCENTES
-- ============================================
-- Voir les ventes effectuées au point de vente

SELECT
  i.created_at AS date_vente,
  i.invoice_number AS numero_facture,
  w.name AS boutique,
  c.name AS client,
  i.total_amount AS montant,
  i.status AS statut,
  i.payment_method AS mode_paiement,
  -- Détails des articles vendus
  (
    SELECT STRING_AGG(
      ii.description || ' (x' || ii.quantity || ')',
      ', '
    )
    FROM invoice_items ii
    WHERE ii.invoice_id = i.id
  ) AS articles_vendus
FROM invoices i
LEFT JOIN warehouses w ON w.id = i.store_id
LEFT JOIN customers c ON c.id = i.customer_id
WHERE i.company_id = 'REMPLACER_PAR_VOTRE_COMPANY_ID'
AND i.notes ILIKE '%Vente%'
AND i.created_at > NOW() - INTERVAL '1 day'
ORDER BY i.created_at DESC
LIMIT 10;

-- ============================================
-- 6. VÉRIFIER LES ASSIGNATIONS ENTREPÔTS
-- ============================================
-- Voir quels entrepôts sont assignés aux boutiques

SELECT
  w1.name AS boutique,
  w1.type AS type_boutique,
  w1.pos_enabled AS pdv_active,
  w2.name AS entrepot_assigne,
  w2.type AS type_entrepot,
  swa.created_at AS date_assignation
FROM store_warehouse_assignments swa
JOIN warehouses w1 ON w1.id = swa.store_id
JOIN warehouses w2 ON w2.id = swa.warehouse_id
WHERE swa.company_id = 'REMPLACER_PAR_VOTRE_COMPANY_ID'
ORDER BY w1.name, w2.name;

-- ============================================
-- 7. DIAGNOSTIC COMPLET - DERNIÈRE VENTE
-- ============================================
-- Affiche tout ce qui s'est passé lors de la dernière vente

WITH derniere_vente AS (
  SELECT
    i.id AS invoice_id,
    i.created_at AS date_vente,
    i.invoice_number AS numero,
    i.store_id AS boutique_id
  FROM invoices i
  WHERE i.company_id = 'REMPLACER_PAR_VOTRE_COMPANY_ID'
  AND i.notes ILIKE '%Vente%'
  ORDER BY i.created_at DESC
  LIMIT 1
)
SELECT
  'VENTE' AS section,
  dv.date_vente,
  dv.numero,
  w.name AS boutique,
  NULL::text AS produit,
  NULL::int AS quantite,
  NULL::int AS stock_avant,
  NULL::int AS stock_apres,
  NULL::timestamp AS date_mouvement
FROM derniere_vente dv
LEFT JOIN warehouses w ON w.id = dv.boutique_id

UNION ALL

SELECT
  'ARTICLES' AS section,
  dv.date_vente,
  dv.numero,
  NULL AS boutique,
  p.name AS produit,
  ii.quantity AS quantite,
  NULL AS stock_avant,
  NULL AS stock_apres,
  NULL AS date_mouvement
FROM derniere_vente dv
JOIN invoice_items ii ON ii.invoice_id = dv.invoice_id
JOIN products p ON p.id = ii.product_id

UNION ALL

SELECT
  'MOUVEMENTS' AS section,
  dv.date_vente,
  dv.numero,
  w.name AS boutique,
  p.name AS produit,
  sm.quantity AS quantite,
  NULL AS stock_avant,
  NULL AS stock_apres,
  sm.created_at AS date_mouvement
FROM derniere_vente dv
JOIN stock_movements sm ON sm.reference_id = dv.invoice_id AND sm.reference_type = 'sale'
JOIN products p ON p.id = sm.product_id
LEFT JOIN warehouses w ON w.id = sm.warehouse_id

UNION ALL

SELECT
  'STOCK ACTUEL' AS section,
  dv.date_vente,
  dv.numero,
  w.name AS boutique,
  p.name AS produit,
  NULL AS quantite,
  NULL AS stock_avant,
  sl.quantity AS stock_apres,
  sl.updated_at AS date_mouvement
FROM derniere_vente dv
JOIN invoice_items ii ON ii.invoice_id = dv.invoice_id
JOIN products p ON p.id = ii.product_id
LEFT JOIN stock_levels sl ON sl.product_id = p.id
LEFT JOIN warehouses w ON w.id = sl.warehouse_id

ORDER BY section, date_mouvement DESC NULLS LAST;

-- ============================================
-- 8. VÉRIFIER LES RLS POLICIES
-- ============================================
-- Voir les politiques RLS appliquées sur stock_levels

SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE schemaname = 'public'
AND tablename = 'stock_levels';

-- ============================================
-- 9. STOCK INCOHÉRENT (Produits sans stock)
-- ============================================
-- Trouver les produits physiques qui n'ont aucun stock enregistré

SELECT
  p.name AS produit,
  p.id AS product_id,
  p.type,
  p.track_stock,
  p.created_at AS date_creation,
  COUNT(sl.id) AS nb_entrees_stock
FROM products p
LEFT JOIN stock_levels sl ON sl.product_id = p.id
WHERE p.company_id = 'REMPLACER_PAR_VOTRE_COMPANY_ID'
AND p.is_active = true
AND p.type = 'product'
AND p.track_stock = true
GROUP BY p.id, p.name, p.type, p.track_stock, p.created_at
HAVING COUNT(sl.id) = 0
ORDER BY p.created_at DESC;

-- ============================================
-- 10. RÉSUMÉ GLOBAL
-- ============================================
-- Vue d'ensemble du système de stock

SELECT
  'Produits actifs' AS metrique,
  COUNT(*) AS valeur
FROM products
WHERE company_id = 'REMPLACER_PAR_VOTRE_COMPANY_ID'
AND is_active = true

UNION ALL

SELECT
  'Produits avec stock suivi',
  COUNT(*)
FROM products
WHERE company_id = 'REMPLACER_PAR_VOTRE_COMPANY_ID'
AND type = 'product'
AND track_stock = true

UNION ALL

SELECT
  'Entrées stock_levels',
  COUNT(*)
FROM stock_levels
WHERE company_id = 'REMPLACER_PAR_VOTRE_COMPANY_ID'

UNION ALL

SELECT
  'Mouvements stock total',
  COUNT(*)
FROM stock_movements
WHERE company_id = 'REMPLACER_PAR_VOTRE_COMPANY_ID'

UNION ALL

SELECT
  'Mouvements dernières 24h',
  COUNT(*)
FROM stock_movements
WHERE company_id = 'REMPLACER_PAR_VOTRE_COMPANY_ID'
AND created_at > NOW() - INTERVAL '1 day'

UNION ALL

SELECT
  'Ventes POS dernières 24h',
  COUNT(*)
FROM invoices
WHERE company_id = 'REMPLACER_PAR_VOTRE_COMPANY_ID'
AND notes ILIKE '%Vente%'
AND created_at > NOW() - INTERVAL '1 day'

UNION ALL

SELECT
  'Boutiques avec POS',
  COUNT(*)
FROM warehouses
WHERE company_id = 'REMPLACER_PAR_VOTRE_COMPANY_ID'
AND type = 'store'
AND pos_enabled = true

UNION ALL

SELECT
  'Assignations entrepôts',
  COUNT(*)
FROM store_warehouse_assignments
WHERE company_id = 'REMPLACER_PAR_VOTRE_COMPANY_ID';
