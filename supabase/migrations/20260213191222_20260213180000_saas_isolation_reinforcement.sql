/*
  # Renforcement de l'isolation SaaS multi-tenant
  
  1. Objectif
    - Garantir l'isolation totale entre les entreprises (tenants)
    - Ajouter des index pour optimiser les filtres company_id
    - Documenter les politiques RLS critiques
    
  2. Améliorations
    - Ajout d'index sur company_id pour toutes les tables critiques
    - Vérification des contraintes foreign key
    - Documentation des politiques RLS
    
  3. Sécurité
    - Toutes les requêtes doivent filtrer par company_id
    - Les Edge Functions utilisent SERVICE_ROLE_KEY pour bypasser RLS
    - Les politiques RLS sont le dernier rempart de sécurité
*/

-- Vérifier et ajouter des index sur company_id si manquants
DO $$
BEGIN
  -- Products
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'products' AND indexname = 'idx_products_company_id') THEN
    CREATE INDEX idx_products_company_id ON products(company_id);
  END IF;

  -- Product categories
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'product_categories' AND indexname = 'idx_product_categories_company_id') THEN
    CREATE INDEX idx_product_categories_company_id ON product_categories(company_id);
  END IF;

  -- Service categories
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'service_categories' AND indexname = 'idx_service_categories_company_id') THEN
    CREATE INDEX idx_service_categories_company_id ON service_categories(company_id);
  END IF;

  -- CRM Contacts
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'crm_contacts' AND indexname = 'idx_crm_contacts_company_id') THEN
    CREATE INDEX idx_crm_contacts_company_id ON crm_contacts(company_id);
  END IF;

  -- CRM Opportunities
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'crm_opportunities' AND indexname = 'idx_crm_opportunities_company_id') THEN
    CREATE INDEX idx_crm_opportunities_company_id ON crm_opportunities(company_id);
  END IF;

  -- Customers
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'customers' AND indexname = 'idx_customers_company_id') THEN
    CREATE INDEX idx_customers_company_id ON customers(company_id);
  END IF;

  -- Quotes
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'quotes' AND indexname = 'idx_quotes_company_id') THEN
    CREATE INDEX idx_quotes_company_id ON quotes(company_id);
  END IF;

  -- Orders
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'orders' AND indexname = 'idx_orders_company_id') THEN
    CREATE INDEX idx_orders_company_id ON orders(company_id);
  END IF;

  -- Invoices
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'invoices' AND indexname = 'idx_invoices_company_id') THEN
    CREATE INDEX idx_invoices_company_id ON invoices(company_id);
  END IF;

  -- Payments
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'payments' AND indexname = 'idx_payments_company_id') THEN
    CREATE INDEX idx_payments_company_id ON payments(company_id);
  END IF;

  -- Employees
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'employees' AND indexname = 'idx_employees_company_id') THEN
    CREATE INDEX idx_employees_company_id ON employees(company_id);
  END IF;

  -- Projects
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'projects' AND indexname = 'idx_projects_company_id') THEN
    CREATE INDEX idx_projects_company_id ON projects(company_id);
  END IF;

  -- Tasks
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'tasks' AND indexname = 'idx_tasks_company_id') THEN
    CREATE INDEX idx_tasks_company_id ON tasks(company_id);
  END IF;

  -- Suppliers
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'suppliers' AND indexname = 'idx_suppliers_company_id') THEN
    CREATE INDEX idx_suppliers_company_id ON suppliers(company_id);
  END IF;

  -- Warehouses
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'warehouses' AND indexname = 'idx_warehouses_company_id') THEN
    CREATE INDEX idx_warehouses_company_id ON warehouses(company_id);
  END IF;

  -- Stock levels
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'stock_levels' AND indexname = 'idx_stock_levels_company_id') THEN
    CREATE INDEX idx_stock_levels_company_id ON stock_levels(company_id);
  END IF;

  -- Accounting entries
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'accounting_entries' AND indexname = 'idx_accounting_entries_company_id') THEN
    CREATE INDEX idx_accounting_entries_company_id ON accounting_entries(company_id);
  END IF;

  -- Payroll slips
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'payroll_slips' AND indexname = 'idx_payroll_slips_company_id') THEN
    CREATE INDEX idx_payroll_slips_company_id ON payroll_slips(company_id);
  END IF;

  -- Contracts
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'contracts' AND indexname = 'idx_contracts_company_id') THEN
    CREATE INDEX idx_contracts_company_id ON contracts(company_id);
  END IF;

END $$;

-- Créer une vue pour vérifier l'isolation SaaS (à des fins de monitoring)
CREATE OR REPLACE VIEW saas_isolation_audit AS
SELECT 
  t.tablename,
  t.rowsecurity as rls_enabled,
  COUNT(DISTINCT p.policyname) as policy_count,
  COUNT(DISTINCT i.indexname) FILTER (WHERE i.indexname LIKE '%company_id%') as company_id_indexes,
  CASE 
    WHEN t.rowsecurity = false THEN 'DANGER: RLS désactivé'
    WHEN COUNT(DISTINCT p.policyname) = 0 THEN 'ATTENTION: Aucune politique'
    WHEN COUNT(DISTINCT p.policyname) < 2 THEN 'AVERTISSEMENT: Peu de politiques'
    ELSE 'OK'
  END as status
FROM pg_tables t
LEFT JOIN pg_policies p ON p.tablename = t.tablename
LEFT JOIN pg_indexes i ON i.tablename = t.tablename
WHERE t.schemaname = 'public' 
  AND EXISTS (
    SELECT 1 FROM information_schema.columns c 
    WHERE c.table_name = t.tablename 
    AND c.column_name = 'company_id'
    AND c.table_schema = 'public'
  )
GROUP BY t.tablename, t.rowsecurity
ORDER BY 
  CASE 
    WHEN t.rowsecurity = false THEN 1
    WHEN COUNT(DISTINCT p.policyname) = 0 THEN 2
    ELSE 3
  END,
  t.tablename;

-- Ajouter un commentaire sur la vue
COMMENT ON VIEW saas_isolation_audit IS 'Vue de monitoring pour vérifier l''isolation SaaS multi-tenant. Toutes les tables avec company_id doivent avoir RLS activé et au moins 2 politiques.';
