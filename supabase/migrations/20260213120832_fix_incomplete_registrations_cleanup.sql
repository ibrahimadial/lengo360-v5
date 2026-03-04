/*
  # Nettoyage des inscriptions incomplètes

  1. Fonction de détection
    - Détecte les comptes sans entreprise (inscriptions échouées)
  
  2. Fonction de nettoyage
    - Supprime les comptes orphelins pour permettre la réinscription
    - Nettoie auth.users et profiles
  
  3. Fonction de vérification avant inscription
    - Vérifie et nettoie automatiquement les comptes incomplets
*/

-- Fonction pour détecter un compte incomplet
CREATE OR REPLACE FUNCTION is_incomplete_registration(p_email text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id uuid;
  v_has_company boolean;
BEGIN
  -- Chercher l'utilisateur par email
  SELECT id INTO v_user_id
  FROM profiles
  WHERE email = p_email;

  -- Si pas trouvé, pas de compte incomplet
  IF v_user_id IS NULL THEN
    RETURN false;
  END IF;

  -- Vérifier si l'utilisateur a une company valide
  SELECT EXISTS(
    SELECT 1 FROM companies WHERE id = (
      SELECT company_id FROM profiles WHERE id = v_user_id
    )
  ) INTO v_has_company;

  -- Si pas de company, c'est un compte incomplet
  RETURN NOT v_has_company;
END;
$$;

-- Fonction pour nettoyer un compte incomplet
CREATE OR REPLACE FUNCTION cleanup_incomplete_registration(p_email text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id uuid;
  v_deleted boolean := false;
BEGIN
  -- Chercher l'utilisateur par email
  SELECT id INTO v_user_id
  FROM profiles
  WHERE email = p_email;

  -- Si pas trouvé, rien à faire
  IF v_user_id IS NULL THEN
    RETURN false;
  END IF;

  -- Vérifier que c'est bien un compte incomplet
  IF NOT is_incomplete_registration(p_email) THEN
    RETURN false;
  END IF;

  -- Supprimer les entrées liées
  DELETE FROM email_verifications WHERE email = p_email OR user_id = v_user_id;
  DELETE FROM active_sessions WHERE user_id = v_user_id;
  DELETE FROM user_mfa_settings WHERE user_id = v_user_id;
  DELETE FROM profiles WHERE id = v_user_id;

  -- Supprimer de auth.users
  DELETE FROM auth.users WHERE id = v_user_id;

  RETURN true;
END;
$$;

-- Fonction pour vérifier et nettoyer avant inscription
CREATE OR REPLACE FUNCTION check_and_cleanup_before_registration(p_email text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result jsonb;
BEGIN
  -- Vérifier si c'est un compte incomplet
  IF is_incomplete_registration(p_email) THEN
    -- Nettoyer le compte incomplet
    PERFORM cleanup_incomplete_registration(p_email);
    
    v_result := jsonb_build_object(
      'success', true,
      'action', 'cleaned',
      'message', 'Compte incomplet nettoyé, inscription possible'
    );
  ELSE
    -- Vérifier si le compte existe et est complet
    IF EXISTS(SELECT 1 FROM profiles WHERE email = p_email AND company_id IS NOT NULL) THEN
      v_result := jsonb_build_object(
        'success', false,
        'action', 'exists',
        'message', 'Cet email est déjà utilisé par un compte actif'
      );
    ELSE
      v_result := jsonb_build_object(
        'success', true,
        'action', 'available',
        'message', 'Email disponible pour inscription'
      );
    END IF;
  END IF;

  RETURN v_result;
END;
$$;

-- Nettoyer tous les comptes incomplets existants
DO $$
DECLARE
  v_orphan RECORD;
  v_cleaned_count integer := 0;
BEGIN
  -- Parcourir tous les profils sans company
  FOR v_orphan IN 
    SELECT p.id, p.email
    FROM profiles p
    WHERE p.company_id IS NULL
      OR NOT EXISTS(SELECT 1 FROM companies WHERE id = p.company_id)
      AND p.email IS NOT NULL
      AND p.email NOT LIKE '%@lengo360.com' -- Garder les comptes admin
  LOOP
    -- Nettoyer chaque compte incomplet
    IF cleanup_incomplete_registration(v_orphan.email) THEN
      v_cleaned_count := v_cleaned_count + 1;
    END IF;
  END LOOP;

  RAISE NOTICE 'Nettoyé % compte(s) incomplet(s)', v_cleaned_count;
END;
$$;
