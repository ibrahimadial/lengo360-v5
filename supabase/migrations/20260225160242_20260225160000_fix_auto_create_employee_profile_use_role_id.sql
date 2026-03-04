/*
  # Corriger auto_create_employee_profile pour utiliser role_id
  
  1. Modifications
    - Mapper le poste de l'employé vers un role_id (UUID) au lieu de role (texte)
    - Chercher le role_id correspondant dans la table roles
    - Utiliser role_id au lieu de role lors de l'insertion dans profiles
*/

CREATE OR REPLACE FUNCTION auto_create_employee_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  employee_record RECORD;
  v_role_id uuid;
  is_portal_admin BOOLEAN;
BEGIN
  -- Vérifier si c'est un admin du portail
  SELECT EXISTS(
    SELECT 1 FROM platform_admin_credentials 
    WHERE email = NEW.email
  ) INTO is_portal_admin;

  -- Si c'est un admin portail, ne rien faire
  IF is_portal_admin THEN
    RETURN NEW;
  END IF;

  -- Chercher un employé avec cet email
  SELECT * INTO employee_record
  FROM employees
  WHERE email = NEW.email
  LIMIT 1;

  -- Si un employé existe, créer son profil
  IF FOUND THEN
    -- Chercher le role_id correspondant au poste de l'employé
    SELECT id INTO v_role_id
    FROM roles
    WHERE company_id = employee_record.company_id
      AND name = employee_record.position
    LIMIT 1;

    -- Si aucun rôle trouvé, prendre le rôle "Utilisateur" par défaut
    IF v_role_id IS NULL THEN
      SELECT id INTO v_role_id
      FROM roles
      WHERE company_id = employee_record.company_id
        AND name = 'Utilisateur'
      LIMIT 1;
    END IF;

    -- Insérer le profil avec role_id
    INSERT INTO profiles (
      id,
      email,
      first_name,
      last_name,
      company_id,
      employee_id,
      role_id,
      role,
      is_active,
      phone
    ) VALUES (
      NEW.id,
      employee_record.email,
      employee_record.first_name,
      employee_record.last_name,
      employee_record.company_id,
      employee_record.id,
      v_role_id,
      'user', -- Colonne legacy
      CASE WHEN employee_record.status = 'active' THEN true ELSE false END,
      employee_record.phone
    )
    ON CONFLICT (id) DO UPDATE
    SET
      employee_id = employee_record.id,
      company_id = employee_record.company_id,
      first_name = employee_record.first_name,
      last_name = employee_record.last_name,
      role_id = v_role_id,
      role = 'user',
      is_active = CASE WHEN employee_record.status = 'active' THEN true ELSE false END,
      phone = COALESCE(profiles.phone, employee_record.phone),
      updated_at = now();
  END IF;

  RETURN NEW;
END;
$$;
