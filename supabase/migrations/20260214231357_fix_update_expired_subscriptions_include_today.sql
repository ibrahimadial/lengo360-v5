/*
  # Correction de la fonction update_expired_subscriptions

  1. Problème identifié
    - La fonction utilisait `< CURRENT_DATE` ce qui excluait le jour même
    - Les abonnements qui expirent aujourd'hui n'étaient pas marqués comme expirés
    - Exemple: Si end_date = '2026-02-14' et CURRENT_DATE = '2026-02-14', la condition était FALSE

  2. Solution
    - Utiliser `<= CURRENT_DATE` pour inclure le jour même
    - Les abonnements expirés aujourd'hui seront immédiatement marqués comme expirés
*/

-- Recréer la fonction avec la condition corrigée
CREATE OR REPLACE FUNCTION update_expired_subscriptions()
RETURNS TABLE(updated_count integer) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  trial_count integer;
  active_count integer;
  total_count integer;
BEGIN
  -- Mettre à jour les essais expirés (inclut aujourd'hui)
  UPDATE company_subscriptions
  SET status = 'expired',
      updated_at = NOW()
  WHERE status = 'trial' 
    AND trial_end_date <= CURRENT_DATE;
  
  GET DIAGNOSTICS trial_count = ROW_COUNT;
  
  -- Mettre à jour les abonnements actifs expirés (inclut aujourd'hui)
  UPDATE company_subscriptions
  SET status = 'expired',
      updated_at = NOW()
  WHERE status = 'active' 
    AND end_date <= CURRENT_DATE;
  
  GET DIAGNOSTICS active_count = ROW_COUNT;
  
  total_count := trial_count + active_count;
  
  RETURN QUERY SELECT total_count;
END;
$$;
