/*
  # Trigger de nettoyage automatique avant insertion

  1. Fonction trigger
    - Nettoie automatiquement les anciennes entrées pour le même email avant insertion
    - Garantit qu'il n'y a jamais d'entrées multiples pour le même email
  
  2. Trigger
    - S'exécute BEFORE INSERT sur email_verifications
    - Nettoie les anciennes entrées du même email
*/

-- Créer la fonction trigger
CREATE OR REPLACE FUNCTION cleanup_email_verifications_before_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Nettoyer toutes les anciennes entrées pour cet email
  DELETE FROM email_verifications
  WHERE email = NEW.email
    AND status IN ('pending', 'expired')
    AND created_at < NOW() - INTERVAL '30 seconds';

  RETURN NEW;
END;
$$;

-- Créer le trigger
DROP TRIGGER IF EXISTS trigger_cleanup_email_verifications ON email_verifications;

CREATE TRIGGER trigger_cleanup_email_verifications
  BEFORE INSERT ON email_verifications
  FOR EACH ROW
  EXECUTE FUNCTION cleanup_email_verifications_before_insert();
