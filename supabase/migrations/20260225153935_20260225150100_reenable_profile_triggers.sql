/*
  # Réactiver les triggers profiles
  
  1. Actions
    - Réactiver tous les triggers sur profiles qui avaient été désactivés pour le debug
*/

-- Réactiver les triggers sur profiles
ALTER TABLE profiles ENABLE TRIGGER auto_create_employee_if_missing_trigger;
ALTER TABLE profiles ENABLE TRIGGER auto_sync_employee_on_profile_change_trigger;
ALTER TABLE profiles ENABLE TRIGGER enforce_employee_limit_trigger;
ALTER TABLE profiles ENABLE TRIGGER sync_employee_company_trigger;
ALTER TABLE profiles ENABLE TRIGGER sync_profile_to_employee_trigger;
ALTER TABLE profiles ENABLE TRIGGER validate_profile_role_department;
