/*
  # Ajouter le rôle Vendeur aux entreprises de type Services

  1. Modifications
    - Modifier la fonction create_default_roles pour inclure le rôle Vendeur pour tous les types d'entreprises
    - Le rôle Vendeur devient un rôle de base, disponible pour services, products et both
    - Assigner les permissions appropriées selon le type d'entreprise

  2. Logique
    - Pour business_type = 'services' → Le Vendeur a accès aux clients, prospects, devis, CRM
    - Pour business_type = 'products' ou 'both' → Le Vendeur a aussi accès au POS et boutiques
*/

-- Supprimer l'ancienne fonction
DROP FUNCTION IF EXISTS create_default_roles(uuid) CASCADE;

-- Créer la nouvelle fonction avec le rôle Vendeur pour tous les types d'entreprises
CREATE OR REPLACE FUNCTION create_default_roles(p_company_id uuid)
RETURNS void AS $$
DECLARE
  v_business_type TEXT;
  v_super_admin_role_id uuid;
  v_dg_role_id uuid;
  v_commercial_dir_role_id uuid;
  v_financial_dir_role_id uuid;
  v_hr_dir_role_id uuid;
  v_legal_dir_role_id uuid;
  v_project_mgr_role_id uuid;
  v_accountant_role_id uuid;
  v_sales_role_id uuid;
  v_employee_role_id uuid;
  v_salesperson_role_id uuid;
  -- Rôles spécifiques aux produits uniquement
  v_store_manager_role_id uuid;
  v_cashier_role_id uuid;
  v_stock_manager_role_id uuid;
  v_module record;
BEGIN
  -- Récupérer le type d'entreprise
  SELECT business_type INTO v_business_type FROM companies WHERE id = p_company_id;

  -- Créer les rôles de base (communs à tous les types) avec ON CONFLICT

  -- Super Admin role
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Super Administrateur', 'Accès complet à tous les modules', true)
  ON CONFLICT (company_id, name) DO UPDATE SET description = EXCLUDED.description
  RETURNING id INTO v_super_admin_role_id;

  -- Directeur Général role
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Directeur Général', 'Direction générale avec accès étendu', false)
  ON CONFLICT (company_id, name) DO UPDATE SET description = EXCLUDED.description
  RETURNING id INTO v_dg_role_id;

  -- Directeur Commercial role
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Directeur Commercial', 'Direction commerciale et ventes', false)
  ON CONFLICT (company_id, name) DO UPDATE SET description = EXCLUDED.description
  RETURNING id INTO v_commercial_dir_role_id;

  -- Directeur Financier role
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Directeur Financier', 'Direction financière et comptable', false)
  ON CONFLICT (company_id, name) DO UPDATE SET description = EXCLUDED.description
  RETURNING id INTO v_financial_dir_role_id;

  -- Responsable RH role
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Responsable RH', 'Gestion des ressources humaines', false)
  ON CONFLICT (company_id, name) DO UPDATE SET description = EXCLUDED.description
  RETURNING id INTO v_hr_dir_role_id;

  -- Directeur Juridique role
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Directeur Juridique', 'Direction juridique', false)
  ON CONFLICT (company_id, name) DO UPDATE SET description = EXCLUDED.description
  RETURNING id INTO v_legal_dir_role_id;

  -- Chef de Projet role
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Chef de Projet', 'Gestion de projets', false)
  ON CONFLICT (company_id, name) DO UPDATE SET description = EXCLUDED.description
  RETURNING id INTO v_project_mgr_role_id;

  -- Comptable role
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Comptable', 'Gestion comptable', false)
  ON CONFLICT (company_id, name) DO UPDATE SET description = EXCLUDED.description
  RETURNING id INTO v_accountant_role_id;

  -- Commercial role
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Commercial', 'Ventes et relation client', false)
  ON CONFLICT (company_id, name) DO UPDATE SET description = EXCLUDED.description
  RETURNING id INTO v_sales_role_id;

  -- Employé role
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Employé', 'Accès de base', false)
  ON CONFLICT (company_id, name) DO UPDATE SET description = EXCLUDED.description
  RETURNING id INTO v_employee_role_id;

  -- Vendeur role (POUR TOUS LES TYPES D'ENTREPRISES)
  INSERT INTO roles (company_id, name, description, is_admin)
  VALUES (p_company_id, 'Vendeur', 'Vente et conseil client', false)
  ON CONFLICT (company_id, name) DO UPDATE SET description = EXCLUDED.description
  RETURNING id INTO v_salesperson_role_id;

  -- Créer les rôles spécifiques aux entreprises de type "products" ou "both" uniquement
  IF v_business_type IN ('products', 'both') THEN
    -- Responsable boutique role
    INSERT INTO roles (company_id, name, description, is_admin)
    VALUES (p_company_id, 'Responsable Boutique', 'Gestion d''une boutique et son équipe', false)
    ON CONFLICT (company_id, name) DO UPDATE SET description = EXCLUDED.description
    RETURNING id INTO v_store_manager_role_id;

    -- Caissier role
    INSERT INTO roles (company_id, name, description, is_admin)
    VALUES (p_company_id, 'Caissier', 'Gestion de la caisse et paiements', false)
    ON CONFLICT (company_id, name) DO UPDATE SET description = EXCLUDED.description
    RETURNING id INTO v_cashier_role_id;

    -- Gestionnaire de stock role
    INSERT INTO roles (company_id, name, description, is_admin)
    VALUES (p_company_id, 'Gestionnaire de Stock', 'Gestion des stocks et inventaires', false)
    ON CONFLICT (company_id, name) DO UPDATE SET description = EXCLUDED.description
    RETURNING id INTO v_stock_manager_role_id;
  END IF;

  -- Supprimer les anciennes permissions avant de les recréer
  DELETE FROM role_permissions WHERE role_id IN (
    v_super_admin_role_id, v_dg_role_id, v_commercial_dir_role_id,
    v_financial_dir_role_id, v_hr_dir_role_id, v_legal_dir_role_id,
    v_project_mgr_role_id, v_accountant_role_id, v_sales_role_id, v_employee_role_id,
    v_salesperson_role_id
  );

  -- Assigner les permissions pour Directeur Général (tous les modules avec permissions complètes)
  FOR v_module IN SELECT id, name FROM modules WHERE name != 'settings'
  LOOP
    INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
    VALUES (v_dg_role_id, v_module.id, true, true, true, true);
  END LOOP;

  -- Assigner les permissions pour Directeur Commercial
  FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'clients', 'prospects', 'quotes', 'orders', 'invoices', 'crm', 'products', 'shipments', 'pos', 'stores')
  LOOP
    INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
    VALUES (v_commercial_dir_role_id, v_module.id, true, true, true, true);
  END LOOP;

  -- Assigner les permissions pour Directeur Financier
  FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'invoices', 'payments', 'accounting', 'suppliers')
  LOOP
    INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
    VALUES (v_financial_dir_role_id, v_module.id, true, true, true, true);
  END LOOP;

  -- Assigner les permissions pour Responsable RH
  FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'hr', 'workplace')
  LOOP
    INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
    VALUES (v_hr_dir_role_id, v_module.id, true, true, true, true);
  END LOOP;

  -- Assigner les permissions pour Directeur Juridique
  FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'legal', 'partnerships')
  LOOP
    INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
    VALUES (v_legal_dir_role_id, v_module.id, true, true, true, true);
  END LOOP;

  -- Assigner les permissions pour Chef de Projet
  FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'projects', 'workplace')
  LOOP
    INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
    VALUES (v_project_mgr_role_id, v_module.id, true, true, true, true);
  END LOOP;

  -- Assigner les permissions pour Comptable
  FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'invoices', 'payments', 'accounting', 'suppliers')
  LOOP
    INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
    VALUES (v_accountant_role_id, v_module.id, true,
      CASE WHEN v_module.name IN ('invoices', 'payments', 'accounting') THEN true ELSE false END,
      CASE WHEN v_module.name IN ('invoices', 'payments', 'accounting') THEN true ELSE false END,
      false);
  END LOOP;

  -- Assigner les permissions pour Commercial
  FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'clients', 'prospects', 'quotes', 'orders', 'products', 'crm')
  LOOP
    INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
    VALUES (v_sales_role_id, v_module.id, true, true, true, false);
  END LOOP;

  -- Assigner les permissions pour Employé (accès de base)
  FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'workplace')
  LOOP
    INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
    VALUES (v_employee_role_id, v_module.id, true, false, false, false);
  END LOOP;

  -- Permissions pour le rôle Vendeur selon le type d'entreprise
  IF v_business_type = 'services' THEN
    -- Pour les entreprises de services: accès aux clients, prospects, devis, CRM, workplace
    FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'clients', 'prospects', 'quotes', 'orders', 'crm', 'workplace')
    LOOP
      INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
      VALUES (v_salesperson_role_id, v_module.id, true,
        CASE WHEN v_module.name IN ('clients', 'prospects', 'quotes', 'orders') THEN true ELSE false END,
        CASE WHEN v_module.name IN ('quotes', 'orders') THEN true ELSE false END,
        false);
    END LOOP;
  ELSE
    -- Pour les entreprises de produits ou mixtes: accès au POS et produits en plus
    FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'pos', 'products', 'clients', 'prospects', 'quotes', 'orders', 'crm', 'workplace')
    LOOP
      INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
      VALUES (v_salesperson_role_id, v_module.id, true,
        CASE WHEN v_module.name IN ('pos', 'clients', 'prospects', 'quotes', 'orders') THEN true ELSE false END,
        CASE WHEN v_module.name IN ('pos', 'quotes', 'orders') THEN true ELSE false END,
        false);
    END LOOP;
  END IF;

  -- Permissions pour les rôles spécifiques aux produits
  IF v_business_type IN ('products', 'both') THEN

    -- Supprimer les anciennes permissions des rôles produits
    DELETE FROM role_permissions WHERE role_id IN (
      v_store_manager_role_id, v_cashier_role_id, v_stock_manager_role_id
    );

    -- Permissions pour Responsable Boutique
    FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'pos', 'stores', 'stock', 'products', 'clients', 'orders', 'invoices', 'payments')
    LOOP
      INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
      VALUES (v_store_manager_role_id, v_module.id, true, true, true, true);
    END LOOP;

    -- Permissions pour Caissier
    FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'pos', 'payments', 'products')
    LOOP
      INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
      VALUES (v_cashier_role_id, v_module.id, true,
        CASE WHEN v_module.name IN ('pos', 'payments') THEN true ELSE false END,
        CASE WHEN v_module.name = 'pos' THEN true ELSE false END,
        false);
    END LOOP;

    -- Permissions pour Gestionnaire de Stock
    FOR v_module IN SELECT id, name FROM modules WHERE name IN ('dashboard', 'stock', 'products', 'warehouses', 'shipments', 'suppliers')
    LOOP
      INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
      VALUES (v_stock_manager_role_id, v_module.id, true, true, true,
        CASE WHEN v_module.name IN ('stock', 'products', 'shipments') THEN true ELSE false END);
    END LOOP;

  END IF;

END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION create_default_roles IS 'Crée les rôles par défaut pour tous les types d''entreprises, avec le rôle Vendeur disponible partout';

-- Créer le rôle Vendeur pour toutes les entreprises de type "services" existantes
DO $$
DECLARE
  company_record RECORD;
BEGIN
  FOR company_record IN
    SELECT id, business_type FROM companies
    WHERE business_type = 'services'
  LOOP
    -- Recréer les rôles pour ces entreprises (cela va créer le rôle Vendeur)
    PERFORM create_default_roles(company_record.id);
  END LOOP;
END $$;