/*
  # Créer la fonction verify_email_otp

  1. Fonction RPC
    - `verify_email_otp` - Vérifie un code OTP pour un email donné
    - Paramètres:
      - p_email (text) - Email à vérifier
      - p_otp_code (text) - Code OTP à 6 chiffres
      - p_verification_type (text) - Type de vérification ('verification', 'login', 'reset')
    - Retourne: boolean (true si valide, false sinon)

  2. Logique
    - Vérifie que le code existe
    - Vérifie qu'il n'a pas expiré (< 10 minutes)
    - Vérifie qu'il n'a pas déjà été utilisé
    - Marque le code comme utilisé si valide
    - Incrémente le compteur de tentatives si invalide
*/

-- Créer la fonction de vérification d'OTP
CREATE OR REPLACE FUNCTION verify_email_otp(
  p_email text,
  p_otp_code text,
  p_verification_type text DEFAULT 'verification'
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_verification_record RECORD;
  v_is_valid boolean := false;
BEGIN
  -- Rechercher le code OTP
  SELECT *
  INTO v_verification_record
  FROM email_verifications
  WHERE LOWER(email) = LOWER(p_email)
    AND otp_code = p_otp_code
    AND verification_type = p_verification_type
    AND used_at IS NULL
    AND verified = false
    AND expires_at > NOW()
    AND attempts < 5
  ORDER BY created_at DESC
  LIMIT 1;

  -- Si trouvé et valide
  IF FOUND THEN
    -- Marquer comme utilisé et vérifié
    UPDATE email_verifications
    SET 
      used_at = NOW(),
      verified = true,
      verified_at = NOW()
    WHERE id = v_verification_record.id;
    
    v_is_valid := true;
  ELSE
    -- Incrémenter les tentatives pour tous les codes non utilisés de cet email
    UPDATE email_verifications
    SET attempts = attempts + 1
    WHERE LOWER(email) = LOWER(p_email)
      AND verification_type = p_verification_type
      AND used_at IS NULL
      AND verified = false
      AND expires_at > NOW();
  END IF;

  RETURN v_is_valid;
END;
$$;

-- Accorder les permissions
GRANT EXECUTE ON FUNCTION verify_email_otp(text, text, text) TO anon, authenticated;
