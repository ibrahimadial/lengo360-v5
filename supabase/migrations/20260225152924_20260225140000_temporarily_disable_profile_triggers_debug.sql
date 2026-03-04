/*
  # Désactiver temporairement les triggers profiles pour debug
  
  1. Actions
    - Désactiver temporairement les triggers sur profiles pour identifier le problème
    - Sera réactivé une fois le problème résolu
*/

-- Désactiver les triggers problématiques sur profiles
ALTER TABLE profiles DISABLE TRIGGER auto_create_employee_if_missing_trigger;
ALTER TABLE profiles DISABLE TRIGGER auto_sync_employee_on_profile_change_trigger;
ALTER TABLE profiles DISABLE TRIGGER enforce_employee_limit_trigger;
ALTER TABLE profiles DISABLE TRIGGER sync_employee_company_trigger;
ALTER TABLE profiles DISABLE TRIGGER sync_profile_to_employee_trigger;
ALTER TABLE profiles DISABLE TRIGGER validate_profile_role_department;
