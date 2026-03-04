/*
  # Corriger tous les triggers auth pour mode sécurisé
  
  1. Modifications
    - Ajouter des try-catch et des vérifications dans tous les triggers
    - Ne jamais laisser un trigger échouer et bloquer la création
    - Logger les erreurs mais continuer l'exécution
  
  2. Triggers corrigés
    - create_profile_for_new_auth_user() - mode sécurisé
    - auto_create_employee_profile() - mode sécurisé
    - sync_phone_to_profile() - mode sécurisé
*/

-- 1. Corriger create_profile_for_new_auth_user en mode sécurisé
CREATE OR REPLACE FUNCTION create_profile_for_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_company_id uuid;
  is_portal_admin BOOLEAN := false;
BEGIN
  -- Mode sécurisé : ne jamais échouer
  BEGIN
    -- Vérifier si c'est un admin du portail
    SELECT EXISTS(
      SELECT 1 FROM platform_admin_credentials 
      WHERE email = NEW.email
    ) INTO is_portal_admin;

    -- Si admin portail, ne rien faire
    IF is_portal_admin THEN
      RETURN NEW;
    END IF;

    -- Vérifier si un profil existe déjà
    IF EXISTS (SELECT 1 FROM profiles WHERE id = NEW.id) THEN
      RETURN NEW;
    END IF;

    -- Chercher company_id depuis les metadata ou employees
    v_company_id := NULL;
    
    IF NEW.raw_app_meta_data ? 'company_id' THEN
      v_company_id := (NEW.raw_app_meta_data->>'company_id')::uuid;
    END IF;

    -- Si pas de company_id, ne pas créer de profil
    IF v_company_id IS NULL THEN
      RETURN NEW;
    END IF;

    -- Créer le profil
    INSERT INTO profiles (
      id,
      email,
      first_name,
      last_name,
      company_id,
      role,
      is_active
    ) VALUES (
      NEW.id,
      NEW.email,
      COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
      COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
      v_company_id,
      'user',
      true
    )
    ON CONFLICT (id) DO NOTHING;

  EXCEPTION WHEN OTHERS THEN
    -- En cas d'erreur, ne rien faire mais continuer
    RAISE WARNING 'create_profile_for_new_auth_user error: %', SQLERRM;
  END;

  RETURN NEW;
END;
$$;

-- 2. Corriger auto_create_employee_profile en mode sécurisé
CREATE OR REPLACE FUNCTION auto_create_employee_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  employee_record RECORD;
  v_role_id uuid;
  is_portal_admin BOOLEAN := false;
BEGIN
  -- Mode sécurisé : ne jamais échouer
  BEGIN
    -- Vérifier si c'est un admin du portail
    SELECT EXISTS(
      SELECT 1 FROM platform_admin_credentials 
      WHERE email = NEW.email
    ) INTO is_portal_admin;

    IF is_portal_admin THEN
      RETURN NEW;
    END IF;

    -- Vérifier si un profil existe déjà
    IF EXISTS (SELECT 1 FROM profiles WHERE id = NEW.id) THEN
      RETURN NEW;
    END IF;

    -- Chercher un employé avec cet email
    SELECT * INTO employee_record
    FROM employees
    WHERE email = NEW.email
    LIMIT 1;

    -- Si aucun employé trouvé, ne rien faire
    IF NOT FOUND THEN
      RETURN NEW;
    END IF;

    -- Chercher le role_id
    SELECT id INTO v_role_id
    FROM roles
    WHERE company_id = employee_record.company_id
      AND name = employee_record.position
    LIMIT 1;

    -- Si aucun rôle trouvé, prendre "Utilisateur"
    IF v_role_id IS NULL THEN
      SELECT id INTO v_role_id
      FROM roles
      WHERE company_id = employee_record.company_id
        AND name = 'Utilisateur'
      LIMIT 1;
    END IF;

    -- Insérer le profil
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
      'user',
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

  EXCEPTION WHEN OTHERS THEN
    -- En cas d'erreur, ne rien faire mais continuer
    RAISE WARNING 'auto_create_employee_profile error: %', SQLERRM;
  END;

  RETURN NEW;
END;
$$;

-- 3. Corriger sync_phone_to_profile en mode sécurisé
CREATE OR REPLACE FUNCTION sync_phone_to_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Mode sécurisé : ne jamais échouer
  BEGIN
    -- Vérifier si le profil existe
    IF NOT EXISTS (SELECT 1 FROM profiles WHERE id = NEW.id) THEN
      RETURN NEW;
    END IF;

    -- Mettre à jour le téléphone si disponible
    IF NEW.phone IS NOT NULL AND NEW.phone != '' THEN
      UPDATE profiles
      SET phone = NEW.phone,
          updated_at = now()
      WHERE id = NEW.id
        AND (phone IS NULL OR phone = '');
    END IF;

  EXCEPTION WHEN OTHERS THEN
    -- En cas d'erreur, ne rien faire mais continuer
    RAISE WARNING 'sync_phone_to_profile error: %', SQLERRM;
  END;

  RETURN NEW;
END;
$$;
