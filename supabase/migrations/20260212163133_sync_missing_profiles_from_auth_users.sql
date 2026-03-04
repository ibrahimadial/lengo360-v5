/*
  # Synchroniser les profils manquants depuis auth.users

  1. Objectif
    - Créer automatiquement les profils manquants pour tous les utilisateurs auth.users
    - Associer les profils aux entreprises via l'email
    - Éviter les erreurs "Utilisateur introuvable" lors de la réinitialisation du mot de passe

  2. Processus
    - Identifier les utilisateurs dans auth.users sans profil
    - Créer les profils manquants avec les informations disponibles
    - Associer à la company si l'email correspond

  3. Sécurité
    - Utilise les informations existantes
    - Ne modifie pas les profils existants
*/

-- Créer les profils manquants pour les utilisateurs auth.users
INSERT INTO profiles (id, company_id, email, role, first_name, last_name)
SELECT 
  au.id,
  c.id as company_id,
  au.email,
  'admin' as role,
  COALESCE(au.raw_user_meta_data->>'first_name', 'User') as first_name,
  COALESCE(au.raw_user_meta_data->>'last_name', 'Account') as last_name
FROM auth.users au
LEFT JOIN profiles p ON p.id = au.id
LEFT JOIN companies c ON LOWER(c.email) = LOWER(au.email)
WHERE p.id IS NULL
  AND au.email IS NOT NULL
ON CONFLICT (id) DO NOTHING;

-- Créer une fonction trigger pour auto-créer les profils
CREATE OR REPLACE FUNCTION create_profile_for_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_company_id uuid;
BEGIN
  -- Chercher la company associée à cet email
  SELECT id INTO v_company_id
  FROM companies
  WHERE LOWER(email) = LOWER(NEW.email)
  LIMIT 1;

  -- Créer le profil
  INSERT INTO profiles (id, company_id, email, role, first_name, last_name)
  VALUES (
    NEW.id,
    v_company_id,
    NEW.email,
    'admin',
    COALESCE(NEW.raw_user_meta_data->>'first_name', 'User'),
    COALESCE(NEW.raw_user_meta_data->>'last_name', 'Account')
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Créer le trigger si il n'existe pas déjà
DROP TRIGGER IF EXISTS on_auth_user_created_create_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_create_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_profile_for_new_auth_user();

-- Commentaire
COMMENT ON FUNCTION create_profile_for_new_auth_user IS 'Crée automatiquement un profil quand un nouvel utilisateur est créé dans auth.users';
