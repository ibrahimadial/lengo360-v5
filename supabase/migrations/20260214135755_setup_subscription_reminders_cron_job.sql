/*
  # Configuration du Cron Job pour les rappels d'expiration d'abonnement
  
  1. Configuration
    - Crée un cron job qui s'exécute tous les jours à 9h00
    - Appelle la fonction edge `send-subscription-expiry-reminders`
    - Envoie automatiquement les rappels email et SMS
  
  2. Sécurité
    - Utilise pg_cron pour l'exécution planifiée
    - Appelle l'edge function via pg_net
*/

-- Créer le cron job pour envoyer les rappels d'expiration automatiquement
SELECT cron.schedule(
  'send-subscription-expiry-reminders',  -- Nom du job
  '0 9 * * *',                           -- Tous les jours à 9h00 (cron format)
  $$
    SELECT
      net.http_post(
        url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'SUPABASE_URL') || '/functions/v1/send-subscription-expiry-reminders',
        headers := jsonb_build_object(
          'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'SUPABASE_SERVICE_ROLE_KEY'),
          'Content-Type', 'application/json'
        ),
        body := '{}'::jsonb
      ) AS request_id;
  $$
);
