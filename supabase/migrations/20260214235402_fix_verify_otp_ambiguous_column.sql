/*
  # Fix verify_otp_code function - ambiguous column reference

  Correction du conflit de nom entre le paramètre de retour "status" 
  et la colonne "status" de la table email_verifications
*/

-- Recréer la fonction avec qualification explicite des colonnes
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

  -- Chercher le code OTP avec qualification explicite
  SELECT 
    ev.id,
    ev.otp_code,
    ev.expires_at,
    ev.created_at,
    ev.attempts,
    ev.status,
    ev.verification_type
  INTO v_record
  FROM email_verifications ev
  WHERE LOWER(ev.email) = LOWER(p_email)
  AND ev.otp_code = p_code
  ORDER BY ev.created_at DESC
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
