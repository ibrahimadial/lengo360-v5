/*
  # Système OTP Universel - Correction Complète

  1. Problèmes identifiés
    - Edge Function utilise Date.now() (temps serveur Edge) au lieu du temps DB
    - Fonction mark_email_verified a une logique d'expiration incorrecte
    - Incohérence entre le moment de création et la vérification
    
  2. Solution
    - Utiliser UNIQUEMENT le temps de la base de données (NOW())
    - Corriger la logique d'expiration : NOW() > expires_at = expiré
    - Fonction pour créer l'OTP directement dans la DB avec NOW()
    - Durée de validité : 10 minutes (600 secondes)
    
  3. Amélioration
    - Limite de 3 tentatives par code
    - Nettoyage automatique des codes expirés
    - Messages d'erreur clairs et détaillés
*/

-- Supprimer les anciennes fonctions pour recréation
DROP FUNCTION IF EXISTS cleanup_expired_otps();
DROP FUNCTION IF EXISTS mark_email_verified(TEXT, TEXT);

-- Fonction pour créer un OTP avec le temps de la base de données
CREATE OR REPLACE FUNCTION create_otp_code(
  p_email TEXT,
  p_verification_type TEXT DEFAULT 'verification',
  p_validity_minutes INTEGER DEFAULT 10
)
RETURNS TABLE(
  otp_code TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_otp TEXT;
  v_expires_at TIMESTAMPTZ;
  v_created_at TIMESTAMPTZ;
BEGIN
  -- Nettoyer les anciens codes pour cet email
  DELETE FROM email_verifications
  WHERE LOWER(email) = LOWER(p_email)
  AND status IN ('pending', 'expired');

  -- Générer un code à 6 chiffres
  v_otp := LPAD(FLOOR(RANDOM() * 1000000)::TEXT, 6, '0');
  
  -- Calculer l'expiration avec le temps de la base de données
  v_created_at := NOW();
  v_expires_at := v_created_at + (p_validity_minutes || ' minutes')::INTERVAL;

  -- Insérer le nouveau code
  INSERT INTO email_verifications (
    email,
    otp_code,
    verification_type,
    expires_at,
    created_at,
    status,
    attempts
  )
  VALUES (
    LOWER(p_email),
    v_otp,
    p_verification_type,
    v_expires_at,
    v_created_at,
    'pending',
    0
  );

  -- Retourner les informations
  RETURN QUERY
  SELECT v_otp, v_expires_at, v_created_at;
END;
$$;

-- Fonction pour vérifier un OTP avec logique correcte
CREATE OR REPLACE FUNCTION verify_otp_code(
  p_email TEXT,
  p_code TEXT
)
RETURNS TABLE(
  is_valid BOOLEAN,
  message TEXT,
  status TEXT,
  time_info JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_record RECORD;
  v_now TIMESTAMPTZ;
  v_time_diff INTERVAL;
  v_remaining_time INTERVAL;
BEGIN
  -- Obtenir l'heure actuelle de la DB
  v_now := NOW();

  -- Chercher le code OTP
  SELECT 
    id,
    otp_code,
    expires_at,
    created_at,
    attempts,
    status,
    verification_type
  INTO v_record
  FROM email_verifications
  WHERE LOWER(email) = LOWER(p_email)
  AND otp_code = p_code
  ORDER BY created_at DESC
  LIMIT 1;

  -- Code non trouvé
  IF v_record.id IS NULL THEN
    RETURN QUERY
    SELECT 
      FALSE,
      'Code OTP invalide ou introuvable',
      'not_found'::TEXT,
      jsonb_build_object(
        'current_time', v_now,
        'error', 'Code does not exist'
      );
    RETURN;
  END IF;

  -- Vérifier le statut
  IF v_record.status = 'used' THEN
    RETURN QUERY
    SELECT 
      FALSE,
      'Ce code a déjà été utilisé',
      'already_used'::TEXT,
      jsonb_build_object(
        'current_time', v_now,
        'created_at', v_record.created_at,
        'expires_at', v_record.expires_at
      );
    RETURN;
  END IF;

  IF v_record.status = 'expired' THEN
    RETURN QUERY
    SELECT 
      FALSE,
      'Ce code a expiré. Veuillez en demander un nouveau',
      'expired'::TEXT,
      jsonb_build_object(
        'current_time', v_now,
        'created_at', v_record.created_at,
        'expires_at', v_record.expires_at,
        'expired_since', EXTRACT(EPOCH FROM (v_now - v_record.expires_at))
      );
    RETURN;
  END IF;

  -- Vérifier les tentatives
  IF v_record.attempts >= 3 THEN
    -- Marquer comme expiré après 3 tentatives
    UPDATE email_verifications
    SET 
      status = 'expired',
      updated_at = v_now
    WHERE id = v_record.id;

    RETURN QUERY
    SELECT 
      FALSE,
      'Nombre maximum de tentatives dépassé. Veuillez demander un nouveau code',
      'max_attempts'::TEXT,
      jsonb_build_object(
        'current_time', v_now,
        'attempts', v_record.attempts
      );
    RETURN;
  END IF;

  -- VÉRIFICATION CORRECTE DE L'EXPIRATION
  -- Si maintenant > expires_at, alors le code est expiré
  IF v_now > v_record.expires_at THEN
    -- Calculer depuis combien de temps il est expiré
    v_time_diff := v_now - v_record.expires_at;

    -- Marquer comme expiré
    UPDATE email_verifications
    SET 
      status = 'expired',
      updated_at = v_now
    WHERE id = v_record.id;

    RETURN QUERY
    SELECT 
      FALSE,
      format('Code expiré depuis %s secondes. Veuillez en demander un nouveau', 
        ROUND(EXTRACT(EPOCH FROM v_time_diff))),
      'expired'::TEXT,
      jsonb_build_object(
        'current_time', v_now,
        'created_at', v_record.created_at,
        'expires_at', v_record.expires_at,
        'expired_since_seconds', ROUND(EXTRACT(EPOCH FROM v_time_diff)),
        'code_age_seconds', ROUND(EXTRACT(EPOCH FROM (v_now - v_record.created_at)))
      );
    RETURN;
  END IF;

  -- CODE VALIDE - Marquer comme vérifié
  v_remaining_time := v_record.expires_at - v_now;

  UPDATE email_verifications
  SET 
    status = 'verified_pending_registration',
    verified_at = v_now,
    updated_at = v_now
  WHERE id = v_record.id;

  RETURN QUERY
  SELECT 
    TRUE,
    'Code vérifié avec succès'::TEXT,
    'verified'::TEXT,
    jsonb_build_object(
      'current_time', v_now,
      'created_at', v_record.created_at,
      'expires_at', v_record.expires_at,
      'verified_at', v_now,
      'remaining_seconds', ROUND(EXTRACT(EPOCH FROM v_remaining_time)),
      'code_age_seconds', ROUND(EXTRACT(EPOCH FROM (v_now - v_record.created_at))),
      'verification_type', v_record.verification_type
    );
END;
$$;

-- Fonction pour incrémenter les tentatives
CREATE OR REPLACE FUNCTION increment_otp_attempts(
  p_email TEXT,
  p_code TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_updated INTEGER;
BEGIN
  UPDATE email_verifications
  SET 
    attempts = attempts + 1,
    updated_at = NOW()
  WHERE LOWER(email) = LOWER(p_email)
  AND otp_code = p_code
  AND status = 'pending';

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated > 0;
END;
$$;

-- Fonction pour marquer un OTP comme utilisé
CREATE OR REPLACE FUNCTION mark_otp_used(
  p_email TEXT,
  p_code TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_updated INTEGER;
BEGIN
  UPDATE email_verifications
  SET 
    status = 'used',
    used_at = NOW(),
    updated_at = NOW()
  WHERE LOWER(email) = LOWER(p_email)
  AND otp_code = p_code
  AND status = 'verified_pending_registration';

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated > 0;
END;
$$;

-- Fonction pour obtenir le statut d'un OTP
CREATE OR REPLACE FUNCTION get_otp_status(
  p_email TEXT
)
RETURNS TABLE(
  has_pending_otp BOOLEAN,
  otp_code TEXT,
  created_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  remaining_seconds INTEGER,
  attempts INTEGER,
  status TEXT,
  verification_type TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_now TIMESTAMPTZ;
BEGIN
  v_now := NOW();

  RETURN QUERY
  SELECT 
    TRUE,
    ev.otp_code,
    ev.created_at,
    ev.expires_at,
    GREATEST(0, ROUND(EXTRACT(EPOCH FROM (ev.expires_at - v_now)))::INTEGER),
    ev.attempts,
    ev.status,
    ev.verification_type
  FROM email_verifications ev
  WHERE LOWER(ev.email) = LOWER(p_email)
  AND ev.status IN ('pending', 'verified_pending_registration')
  AND ev.expires_at > v_now
  ORDER BY ev.created_at DESC
  LIMIT 1;
END;
$$;

-- Remplacer l'ancienne fonction mark_email_verified pour compatibilité
CREATE OR REPLACE FUNCTION mark_email_verified(p_email TEXT, p_code TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_is_valid BOOLEAN;
BEGIN
  -- Utiliser la nouvelle fonction
  SELECT is_valid INTO v_is_valid
  FROM verify_otp_code(p_email, p_code)
  LIMIT 1;

  RETURN COALESCE(v_is_valid, FALSE);
END;
$$;

-- Vue pour surveiller les OTP actifs
CREATE OR REPLACE VIEW active_otp_codes AS
SELECT 
  email,
  otp_code,
  verification_type,
  status,
  created_at,
  expires_at,
  NOW() as current_time,
  CASE 
    WHEN expires_at > NOW() THEN 
      EXTRACT(EPOCH FROM (expires_at - NOW()))::INTEGER
    ELSE 0
  END as remaining_seconds,
  attempts,
  CASE 
    WHEN NOW() > expires_at THEN 'EXPIRED'
    WHEN attempts >= 3 THEN 'MAX_ATTEMPTS'
    WHEN status = 'verified_pending_registration' THEN 'VERIFIED'
    ELSE 'VALID'
  END as actual_status
FROM email_verifications
WHERE status IN ('pending', 'verified_pending_registration')
ORDER BY created_at DESC;

-- Fonction pour nettoyer les OTP expirés (appelée par cron)
CREATE OR REPLACE FUNCTION cleanup_expired_otps()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_deleted INTEGER;
BEGIN
  -- Marquer comme expirés les codes dont le temps est dépassé
  UPDATE email_verifications
  SET status = 'expired'
  WHERE status = 'pending'
  AND expires_at < NOW();

  -- Supprimer les codes expirés de plus de 24 heures
  DELETE FROM email_verifications
  WHERE status IN ('expired', 'used')
  AND updated_at < (NOW() - INTERVAL '24 hours');

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

-- Commentaire sur les fonctions pour documentation
COMMENT ON FUNCTION create_otp_code IS 'Crée un code OTP en utilisant le temps de la base de données. Durée par défaut: 10 minutes';
COMMENT ON FUNCTION verify_otp_code IS 'Vérifie un code OTP avec logique d''expiration correcte: NOW() > expires_at = expiré';
COMMENT ON FUNCTION get_otp_status IS 'Obtient le statut actuel d''un OTP pour un email donné';
COMMENT ON FUNCTION cleanup_expired_otps IS 'Nettoie les OTP expirés. À appeler via cron job.';
