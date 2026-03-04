/*
  # Fonction pour vérifier si un email existe

  1. Fonction RPC
    - `check_email_exists` - Vérifie si un email existe dans le système
    - Paramètre: p_email (text) - Email à vérifier
    - Retourne: JSON avec email_exists (boolean) et user_id (uuid si trouvé)

  2. Sécurité
    - Accessible par tous (anon, authenticated)
    - Retourne uniquement si l'email existe et l'ID utilisateur
    - Ne retourne pas d'autres informations sensibles
*/

-- Créer la fonction de vérification d'email
CREATE OR REPLACE FUNCTION check_email_exists(p_email text)
RETURNS TABLE (
  email_exists boolean,
  user_id uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    true as email_exists,
    p.id as user_id
  FROM profiles p
  WHERE LOWER(p.email) = LOWER(p_email)
  LIMIT 1;

  -- Si aucun résultat, retourner false
  IF NOT FOUND THEN
    RETURN QUERY
    SELECT
      false as email_exists,
      NULL::uuid as user_id;
  END IF;

  RETURN;
END;
$$;

-- Accorder les permissions
GRANT EXECUTE ON FUNCTION check_email_exists(text) TO anon, authenticated;

-- Commentaire
COMMENT ON FUNCTION check_email_exists IS 'Vérifie si un email existe dans le système et retourne l''ID utilisateur si trouvé';
