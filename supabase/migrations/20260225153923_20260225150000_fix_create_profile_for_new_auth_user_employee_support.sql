/*
  # Corriger la fonction create_profile_for_new_auth_user
  
  1. Modifications
    - Ne plus créer de profil si aucune company n'est trouvée (évite les erreurs)
    - Vérifier d'abord si un employé existe avec cet email
    - Si employé existe, utiliser sa company_id
    - Sinon, chercher une company avec cet email
    - Ne créer le profil que si on a trouvé une company valide
*/

CREATE OR REPLACE FUNCTION create_profile_for_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_company_id uuid;
  v_employee_id uuid;
  v_first_name text;
  v_last_name text;
  v_phone text;
BEGIN
  -- D'abord chercher si un employé existe avec cet email
  SELECT id, company_id, first_name, last_name, phone
  INTO v_employee_id, v_company_id, v_first_name, v_last_name, v_phone
  FROM employees
  WHERE LOWER(email) = LOWER(NEW.email)
  LIMIT 1;

  -- Si pas d'employé trouvé, chercher une company avec cet email
  IF v_company_id IS NULL THEN
    SELECT id INTO v_company_id
    FROM companies
    WHERE LOWER(email) = LOWER(NEW.email)
    LIMIT 1;
  END IF;

  -- Ne créer le profil que si on a trouvé une company valide
  IF v_company_id IS NOT NULL THEN
    INSERT INTO profiles (
      id, 
      company_id, 
      employee_id,
      email, 
      role, 
      first_name, 
      last_name,
      phone
    )
    VALUES (
      NEW.id,
      v_company_id,
      v_employee_id,
      NEW.email,
      'admin', -- Par défaut admin si c'est une company, sera écrasé par auto_create_employee_profile si c'est un employé
      COALESCE(v_first_name, NEW.raw_user_meta_data->>'first_name', 'User'),
      COALESCE(v_last_name, NEW.raw_user_meta_data->>'last_name', 'Account'),
      COALESCE(v_phone, NEW.phone)
    )
    ON CONFLICT (id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;
