-- Script pour vérifier vos documents
-- Exécutez ceci dans votre console Supabase

-- 1. Vérifier le company_id de l'utilisateur connecté
SELECT
  id,
  email,
  raw_user_meta_data->>'company_id' as company_id,
  raw_user_meta_data->>'full_name' as full_name
FROM auth.users
WHERE email = 'VOTRE_EMAIL_ICI'; -- Remplacez par votre email

-- 2. Compter les factures (remplacez COMPANY_ID par le résultat ci-dessus)
SELECT
  'Factures' as type,
  status,
  COUNT(*) as count
FROM invoices
WHERE company_id = 'COMPANY_ID_ICI'
GROUP BY status;

-- 3. Compter les devis
SELECT
  'Devis' as type,
  status,
  COUNT(*) as count
FROM quotes
WHERE company_id = 'COMPANY_ID_ICI'
GROUP BY status;

-- 4. Compter les bons de commande
SELECT
  'Commandes' as type,
  status,
  COUNT(*) as count
FROM orders
WHERE company_id = 'COMPANY_ID_ICI'
GROUP BY status;

-- 5. Afficher la dernière facture
SELECT
  id,
  invoice_number,
  status,
  total_amount,
  created_at,
  (SELECT COUNT(*) FROM invoice_items WHERE invoice_id = invoices.id) as items_count
FROM invoices
WHERE company_id = 'COMPANY_ID_ICI'
ORDER BY created_at DESC
LIMIT 1;

-- 6. Afficher le dernier devis
SELECT
  id,
  quote_number,
  status,
  total_amount,
  created_at,
  (SELECT COUNT(*) FROM quote_items WHERE quote_id = quotes.id) as items_count
FROM quotes
WHERE company_id = 'COMPANY_ID_ICI'
ORDER BY created_at DESC
LIMIT 1;

-- 7. Afficher le dernier bon de commande
SELECT
  id,
  order_number,
  status,
  total_amount,
  created_at,
  (SELECT COUNT(*) FROM order_items WHERE order_id = orders.id) as items_count
FROM orders
WHERE company_id = 'COMPANY_ID_ICI'
ORDER BY created_at DESC
LIMIT 1;
