/*
  # Fix Budget Permissions - Correct Role Names
  
  1. Changes
    - Update configure_budget_permissions_for_company function to use correct role names
    - Apply corrected permissions to existing companies
  
  2. Corrected Role Names
    - "Super Administrateur" (instead of "Super Admin")
    - "Directeur Général"
    - "Directeur Financier" (instead of "Responsable de Finance")
    - "Comptable"
*/

-- Drop and recreate the function with correct role names
CREATE OR REPLACE FUNCTION configure_budget_permissions_for_company(company_uuid uuid)
RETURNS void AS $$
DECLARE
  budget_submenu_id uuid;
  role_record RECORD;
BEGIN
  -- Get budget sub-menu ID
  SELECT id INTO budget_submenu_id 
  FROM sub_menu_items 
  WHERE sub_menu_key = 'accounting_budget';
  
  IF budget_submenu_id IS NULL THEN
    RAISE EXCEPTION 'Budget sub-menu not found';
  END IF;
  
  -- Configure permissions for each role in the company
  FOR role_record IN 
    SELECT id, name 
    FROM roles 
    WHERE company_id = company_uuid
  LOOP
    -- Grant full access to authorized roles (using correct names)
    IF role_record.name IN ('Super Administrateur', 'Directeur Général', 'Directeur Financier', 'Comptable') THEN
      INSERT INTO role_sub_menu_permissions (
        role_id,
        sub_menu_id,
        can_view,
        can_create,
        can_update,
        can_delete
      ) VALUES (
        role_record.id,
        budget_submenu_id,
        true,
        true,
        true,
        true
      )
      ON CONFLICT (role_id, sub_menu_id) 
      DO UPDATE SET
        can_view = true,
        can_create = true,
        can_update = true,
        can_delete = true,
        updated_at = now();
    ELSE
      -- Explicitly deny access to all other roles
      INSERT INTO role_sub_menu_permissions (
        role_id,
        sub_menu_id,
        can_view,
        can_create,
        can_update,
        can_delete
      ) VALUES (
        role_record.id,
        budget_submenu_id,
        false,
        false,
        false,
        false
      )
      ON CONFLICT (role_id, sub_menu_id) 
      DO UPDATE SET
        can_view = false,
        can_create = false,
        can_update = false,
        can_delete = false,
        updated_at = now();
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Re-apply permissions to all existing companies with corrected role names
DO $$
DECLARE
  company_record RECORD;
BEGIN
  FOR company_record IN SELECT id FROM companies
  LOOP
    PERFORM configure_budget_permissions_for_company(company_record.id);
  END LOOP;
END $$;
