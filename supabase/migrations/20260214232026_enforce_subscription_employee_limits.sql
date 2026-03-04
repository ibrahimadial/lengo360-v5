/*
  # Système de validation des limites d'utilisateurs par abonnement

  1. Problème identifié
    - EASY LINK GUINEA a 7 utilisateurs avec un plan Connect (max 5)
    - Aucune validation n'empêche le dépassement de limite
    - Pas de blocage lors de l'ajout d'utilisateurs au-delà de la limite

  2. Solution
    - Fonction pour vérifier la limite d'utilisateurs avant ajout
    - Trigger pour bloquer l'insertion si limite dépassée
    - Fonction pour suggérer le bon plan selon le nombre d'utilisateurs
    - Blocage des renouvellements avec un plan insuffisant

  3. Règles
    - Free: max 2 utilisateurs
    - Connect: max 5 utilisateurs
    - Business: max 50 utilisateurs
    - Enterprise: illimité
*/

-- Fonction pour vérifier si l'ajout d'un utilisateur dépasse la limite
CREATE OR REPLACE FUNCTION check_employee_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_current_count integer;
  v_max_employees integer;
  v_subscription_status text;
  v_plan_name text;
BEGIN
  -- Compter le nombre actuel d'utilisateurs de cette société
  SELECT COUNT(*) INTO v_current_count
  FROM profiles
  WHERE company_id = NEW.company_id;

  -- Récupérer la limite et le statut de l'abonnement actif
  SELECT 
    sp.max_employees,
    cs.status,
    sp.name
  INTO v_max_employees, v_subscription_status, v_plan_name
  FROM company_subscriptions cs
  JOIN subscription_plans sp ON sp.id = cs.plan_id
  WHERE cs.company_id = NEW.company_id
    AND cs.status IN ('active', 'trial')
  ORDER BY cs.created_at DESC
  LIMIT 1;

  -- Si pas d'abonnement actif, limiter à 2 utilisateurs (plan Free)
  IF v_max_employees IS NULL THEN
    v_max_employees := 2;
    v_plan_name := 'Free';
  END IF;

  -- Vérifier si la limite est dépassée
  IF v_current_count >= v_max_employees THEN
    RAISE EXCEPTION 'Limite d''utilisateurs atteinte pour le plan %. Nombre actuel: %, Maximum autorisé: %. Veuillez mettre à niveau votre abonnement.', 
      v_plan_name, v_current_count, v_max_employees
      USING HINT = 'Contactez le support ou mettez à niveau vers un plan supérieur';
  END IF;

  RETURN NEW;
END;
$$;

-- Trigger pour vérifier la limite avant l'insertion d'un utilisateur
DROP TRIGGER IF EXISTS enforce_employee_limit_trigger ON profiles;
CREATE TRIGGER enforce_employee_limit_trigger
  BEFORE INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION check_employee_limit();

-- Fonction pour suggérer le bon plan selon le nombre d'utilisateurs
CREATE OR REPLACE FUNCTION suggest_plan_for_employee_count(p_employee_count integer)
RETURNS TABLE(
  plan_id uuid,
  plan_name text,
  max_employees integer,
  is_sufficient boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sp.id,
    sp.name,
    sp.max_employees,
    (sp.max_employees >= p_employee_count) as is_sufficient
  FROM subscription_plans sp
  WHERE sp.name != 'Free'
  ORDER BY sp.max_employees ASC;
END;
$$;

-- Fonction pour valider qu'un plan peut accueillir les utilisateurs actuels
CREATE OR REPLACE FUNCTION validate_plan_for_company(
  p_company_id uuid,
  p_plan_id uuid
)
RETURNS TABLE(
  is_valid boolean,
  current_users integer,
  max_allowed integer,
  difference integer,
  message text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_current_users integer;
  v_max_allowed integer;
  v_plan_name text;
BEGIN
  -- Compter les utilisateurs actuels
  SELECT COUNT(*) INTO v_current_users
  FROM profiles
  WHERE company_id = p_company_id;

  -- Récupérer la limite du plan
  SELECT max_employees, name INTO v_max_allowed, v_plan_name
  FROM subscription_plans
  WHERE id = p_plan_id;

  -- Retourner le résultat
  RETURN QUERY
  SELECT 
    (v_current_users <= v_max_allowed) as is_valid,
    v_current_users,
    v_max_allowed,
    (v_max_allowed - v_current_users) as difference,
    CASE 
      WHEN v_current_users <= v_max_allowed THEN 
        'Le plan ' || v_plan_name || ' peut accueillir vos ' || v_current_users || ' utilisateurs.'
      ELSE 
        'Le plan ' || v_plan_name || ' ne peut pas accueillir vos ' || v_current_users || ' utilisateurs (limite: ' || v_max_allowed || '). Veuillez choisir un plan supérieur.'
    END as message;
END;
$$;

-- Créer une vue pour afficher les sociétés qui dépassent leur limite
CREATE OR REPLACE VIEW companies_exceeding_limits AS
SELECT 
  c.id as company_id,
  c.name as company_name,
  sp.name as plan_name,
  sp.max_employees as plan_limit,
  COUNT(p.id) as actual_users,
  (COUNT(p.id) - sp.max_employees) as excess_users,
  cs.status as subscription_status,
  cs.end_date
FROM companies c
JOIN company_subscriptions cs ON cs.company_id = c.id
JOIN subscription_plans sp ON sp.id = cs.plan_id
LEFT JOIN profiles p ON p.company_id = c.id
WHERE cs.status IN ('active', 'trial', 'expired')
GROUP BY c.id, c.name, sp.name, sp.max_employees, cs.status, cs.end_date
HAVING COUNT(p.id) > sp.max_employees
ORDER BY excess_users DESC;

-- Ajouter une colonne pour marquer les sociétés nécessitant un upgrade
ALTER TABLE companies 
ADD COLUMN IF NOT EXISTS requires_upgrade boolean DEFAULT false;

-- Mettre à jour EASY LINK GUINEA pour marquer qu'un upgrade est nécessaire
UPDATE companies
SET requires_upgrade = true
WHERE id = '4d9ec866-cf4f-49e4-8373-bba431e921cb';
