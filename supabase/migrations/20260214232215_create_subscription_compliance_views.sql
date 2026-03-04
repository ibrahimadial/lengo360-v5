/*
  # Vues pour la conformité des abonnements

  1. Objectif
    - Fournir des vues faciles à utiliser pour l'interface admin
    - Identifier rapidement les entreprises en non-conformité
    - Suggérer automatiquement les actions correctives

  2. Vues créées
    - subscription_compliance_report: Rapport complet de conformité
    - companies_needing_upgrade: Entreprises nécessitant un upgrade obligatoire
*/

-- Vue détaillée de conformité des abonnements
CREATE OR REPLACE VIEW subscription_compliance_report AS
SELECT 
  c.id as company_id,
  c.name as company_name,
  c.email as company_email,
  c.requires_upgrade,
  cs.id as subscription_id,
  cs.status as subscription_status,
  sp.name as current_plan,
  sp.max_employees as plan_limit,
  COUNT(p.id) as actual_users,
  (COUNT(p.id) - sp.max_employees) as excess_users,
  (COUNT(p.id) > sp.max_employees) as is_non_compliant,
  cs.start_date,
  cs.end_date,
  CASE 
    WHEN cs.status = 'expired' THEN 'Abonnement expiré'
    WHEN COUNT(p.id) > sp.max_employees THEN 'Dépassement de limite'
    ELSE 'Conforme'
  END as compliance_status,
  -- Suggérer le plan minimum requis
  (
    SELECT sp2.name 
    FROM subscription_plans sp2
    WHERE sp2.max_employees >= COUNT(p.id)
    AND sp2.name != 'Free'
    ORDER BY sp2.max_employees ASC
    LIMIT 1
  ) as suggested_plan,
  -- Vérifier si le plan est restreint
  EXISTS (
    SELECT 1 FROM company_plan_restrictions cpr
    WHERE cpr.company_id = c.id
    AND cpr.restricted_plan_id = sp.id
  ) as has_restrictions
FROM companies c
LEFT JOIN company_subscriptions cs ON cs.company_id = c.id
LEFT JOIN subscription_plans sp ON sp.id = cs.plan_id
LEFT JOIN profiles p ON p.company_id = c.id
WHERE cs.status IN ('active', 'trial', 'expired', 'pending')
GROUP BY c.id, c.name, c.email, c.requires_upgrade, cs.id, cs.status, sp.name, sp.max_employees, sp.id, cs.start_date, cs.end_date
ORDER BY excess_users DESC NULLS LAST, cs.end_date ASC;

-- Vue des entreprises nécessitant un upgrade obligatoire
CREATE OR REPLACE VIEW companies_needing_upgrade AS
SELECT 
  scr.*,
  cpr.reason as restriction_reason,
  sp_min.name as minimum_required_plan
FROM subscription_compliance_report scr
LEFT JOIN company_plan_restrictions cpr ON cpr.company_id = scr.company_id 
  AND cpr.restricted_plan_id = (SELECT id FROM subscription_plans WHERE name = scr.current_plan)
LEFT JOIN subscription_plans sp_min ON sp_min.id = cpr.minimum_required_plan_id
WHERE scr.is_non_compliant = true
  OR scr.has_restrictions = true
ORDER BY scr.excess_users DESC;

-- Fonction pour obtenir un résumé de conformité global
CREATE OR REPLACE FUNCTION get_subscription_compliance_summary()
RETURNS TABLE(
  total_companies bigint,
  compliant_companies bigint,
  non_compliant_companies bigint,
  companies_with_restrictions bigint,
  expired_subscriptions bigint
)
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT 
    COUNT(DISTINCT company_id) as total_companies,
    COUNT(DISTINCT CASE WHEN is_non_compliant = false AND subscription_status IN ('active', 'trial') THEN company_id END) as compliant_companies,
    COUNT(DISTINCT CASE WHEN is_non_compliant = true THEN company_id END) as non_compliant_companies,
    COUNT(DISTINCT CASE WHEN has_restrictions = true THEN company_id END) as companies_with_restrictions,
    COUNT(DISTINCT CASE WHEN subscription_status = 'expired' THEN company_id END) as expired_subscriptions
  FROM subscription_compliance_report;
$$;

-- Fonction pour automatiquement restreindre les plans pour les entreprises non-conformes
CREATE OR REPLACE FUNCTION auto_restrict_non_compliant_companies()
RETURNS TABLE(
  company_id uuid,
  company_name text,
  restricted_plan text,
  reason text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_record record;
  v_restricted_plan_id uuid;
  v_min_plan_id uuid;
BEGIN
  -- Pour chaque entreprise dépassant sa limite
  FOR v_record IN 
    SELECT 
      c.id,
      c.name,
      sp.id as current_plan_id,
      sp.name as current_plan_name,
      COUNT(p.id) as user_count,
      sp.max_employees
    FROM companies c
    JOIN company_subscriptions cs ON cs.company_id = c.id
    JOIN subscription_plans sp ON sp.id = cs.plan_id
    LEFT JOIN profiles p ON p.company_id = c.id
    WHERE cs.status IN ('active', 'trial', 'expired')
    GROUP BY c.id, c.name, sp.id, sp.name, sp.max_employees
    HAVING COUNT(p.id) > sp.max_employees
  LOOP
    -- Trouver le plan minimum requis
    SELECT id INTO v_min_plan_id
    FROM subscription_plans
    WHERE max_employees >= v_record.user_count
    AND name != 'Free'
    ORDER BY max_employees ASC
    LIMIT 1;

    -- Insérer la restriction si elle n'existe pas
    INSERT INTO company_plan_restrictions (
      company_id,
      restricted_plan_id,
      reason,
      minimum_required_plan_id
    )
    VALUES (
      v_record.id,
      v_record.current_plan_id,
      format('Entreprise avec %s utilisateurs, dépassement de la limite de %s utilisateurs du plan %s', 
        v_record.user_count, v_record.max_employees, v_record.current_plan_name),
      v_min_plan_id
    )
    ON CONFLICT (company_id, restricted_plan_id) DO NOTHING;

    -- Marquer l'entreprise comme nécessitant un upgrade
    UPDATE companies
    SET requires_upgrade = true
    WHERE id = v_record.id;

    -- Retourner le résultat
    RETURN QUERY
    SELECT 
      v_record.id,
      v_record.name,
      v_record.current_plan_name,
      format('Dépassement de %s utilisateurs (limite: %s)', 
        v_record.user_count, v_record.max_employees);
  END LOOP;
END;
$$;

-- Activer le realtime pour les restrictions de plans
ALTER PUBLICATION supabase_realtime ADD TABLE company_plan_restrictions;
