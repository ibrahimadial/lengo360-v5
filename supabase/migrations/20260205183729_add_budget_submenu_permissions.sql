/*
  # Add Budget Sub-Menu with Permissions
  
  1. Changes
    - Add "Budget" sub-menu to accounting module
    - Configure permissions for specific roles:
      - Super Admin (full access)
      - Directeur Général (full access)
      - Responsable de Finance (full access)
      - Comptable (full access)
  
  2. Security
    - Only specified roles can access Budget module
    - All other roles are explicitly denied
*/

-- Add Budget sub-menu item to accounting module
INSERT INTO sub_menu_items (
  module_key, 
  sub_menu_key, 
  sub_menu_name, 
  description, 
  icon, 
  route, 
  display_order,
  is_active
) VALUES (
  'accounting',
  'accounting_budget',
  'Budget',
  'Gestion budgétaire et suivi',
  'PieChart',
  '/accounting/budget',
  7,
  true
)
ON CONFLICT (sub_menu_key) DO NOTHING;

-- Update display order for other accounting items to make room
UPDATE sub_menu_items 
SET display_order = display_order + 1 
WHERE module_key = 'accounting' 
  AND display_order >= 7 
  AND sub_menu_key != 'accounting_budget';

-- Create function to configure budget permissions for a company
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
    -- Grant full access to authorized roles
    IF role_record.name IN ('Super Admin', 'Directeur Général', 'Responsable de Finance', 'Comptable') THEN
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

-- Apply permissions to all existing companies
DO $$
DECLARE
  company_record RECORD;
BEGIN
  FOR company_record IN SELECT id FROM companies
  LOOP
    PERFORM configure_budget_permissions_for_company(company_record.id);
  END LOOP;
END $$;

-- Create trigger to auto-configure budget permissions for new companies
CREATE OR REPLACE FUNCTION auto_configure_budget_permissions()
RETURNS TRIGGER AS $$
BEGIN
  -- Wait a bit to ensure roles are created
  PERFORM pg_sleep(0.5);
  
  -- Configure budget permissions
  PERFORM configure_budget_permissions_for_company(NEW.id);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS trigger_auto_configure_budget_permissions ON companies;

-- Create trigger
CREATE TRIGGER trigger_auto_configure_budget_permissions
  AFTER INSERT ON companies
  FOR EACH ROW
  EXECUTE FUNCTION auto_configure_budget_permissions();
