/*
  # Nettoyage automatique des email_verifications non utilisées

  1. Fonction de nettoyage
    - Nettoie les entrées en statut "pending" de plus de 5 minutes
    - Nettoie les entrées "verified" mais jamais converties en compte (plus de 30 secondes)
  
  2. Tâche planifiée
    - Exécution toutes les minutes via pg_cron
    - Prévient l'accumulation d'entrées orphelines
*/

-- Créer la fonction de nettoyage
CREATE OR REPLACE FUNCTION cleanup_stale_email_verifications()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Nettoyer les entrées expirées (plus de 5 minutes)
  DELETE FROM email_verifications
  WHERE status = 'pending'
    AND created_at < NOW() - INTERVAL '5 minutes';

  -- Nettoyer les entrées vérifiées mais jamais utilisées (plus de 30 secondes après vérification)
  DELETE FROM email_verifications
  WHERE status = 'pending'
    AND verified = true
    AND verified_at < NOW() - INTERVAL '30 seconds'
    AND user_id IS NULL;

  -- Nettoyer les entrées avec expires_at dépassé
  DELETE FROM email_verifications
  WHERE expires_at < NOW()
    AND status IN ('pending', 'expired');

END;
$$;

-- Créer une tâche cron pour exécuter le nettoyage toutes les minutes
-- Note: pg_cron doit être activé dans Supabase
SELECT cron.schedule(
  'cleanup-email-verifications',
  '*/1 * * * *', -- Toutes les minutes
  $$SELECT cleanup_stale_email_verifications();$$
);

-- Exécuter immédiatement pour nettoyer les anciennes entrées
SELECT cleanup_stale_email_verifications();
