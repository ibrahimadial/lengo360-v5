/*
  # Configuration du Cron Job pour mettre à jour automatiquement les abonnements expirés

  1. Configuration
    - Crée un cron job qui s'exécute tous les jours à minuit (00:00)
    - Appelle la fonction `update_expired_subscriptions()` pour mettre à jour automatiquement les statuts
    - Met à jour les essais expirés (status='trial' + trial_end_date dépassé)
    - Met à jour les abonnements actifs expirés (status='active' + end_date dépassé)

  2. Exécution
    - Cron format: '0 0 * * *' = tous les jours à minuit
    - Utilise la fonction existante `update_expired_subscriptions()`
    - S'exécute indépendamment du cron job d'envoi de rappels
*/

-- Créer le cron job pour mettre à jour automatiquement les abonnements expirés
SELECT cron.schedule(
  'auto-update-expired-subscriptions',  -- Nom du job
  '0 0 * * *',                          -- Tous les jours à minuit (00:00)
  $$
    SELECT update_expired_subscriptions();
  $$
);
