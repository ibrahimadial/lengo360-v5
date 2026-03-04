/*
  # Système de blocage des plans insuffisants

  1. Objectif
    - Empêcher les entreprises de souscrire à un plan insuffisant pour leur nombre d'utilisateurs
    - Bloquer EASY LINK GUINEA du plan Connect (5 max) car ils ont 7 utilisateurs
    - Les forcer vers Business (50 max) ou supérieur

  2. Solution
    - Table pour gérer les restrictions de plans par entreprise
    - Trigger pour valider le plan lors de la création d'abonnement
    - Fonction pour vérifier la compatibilité plan/entreprise
*/

-- Table pour gérer les restrictions de plans
CREATE TABLE IF NOT EXISTS company_plan_restrictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  restricted_plan_id uuid REFERENCES subscription_plans(id) ON DELETE CASCADE NOT NULL,
  reason text NOT NULL,
  minimum_required_plan_id uuid REFERENCES subscription_plans(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT NOW(),
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  UNIQUE(company_id, restricted_plan_id)
);

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_company_plan_restrictions_company ON company_plan_restrictions(company_id);

-- Activer RLS
ALTER TABLE company_plan_restrictions ENABLE ROW LEVEL SECURITY;

-- Politique RLS : Seulement les admins peuvent voir les restrictions
CREATE POLICY "Super admins can view all restrictions"
  ON company_plan_restrictions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      JOIN roles r ON r.id = p.role_id
      WHERE p.id = auth.uid()
      AND r.name = 'Super Administrateur'
    )
  );

-- Politique RLS : Seulement les Super Admins peuvent modifier
CREATE POLICY "Super admins can manage restrictions"
  ON company_plan_restrictions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      JOIN roles r ON r.id = p.role_id
      WHERE p.id = auth.uid()
      AND r.name = 'Super Administrateur'
    )
  );

-- Fonction pour vérifier si un plan est autorisé pour une entreprise
CREATE OR REPLACE FUNCTION check_plan_subscription_allowed()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_current_users integer;
  v_plan_max_users integer;
  v_plan_name text;
  v_is_restricted boolean;
  v_restriction_reason text;
  v_min_required_plan_name text;
BEGIN
  -- Compter les utilisateurs actuels de l'entreprise
  SELECT COUNT(*) INTO v_current_users
  FROM profiles
  WHERE company_id = NEW.company_id;

  -- Récupérer les infos du plan
  SELECT max_employees, name INTO v_plan_max_users, v_plan_name
  FROM subscription_plans
  WHERE id = NEW.plan_id;

  -- Vérifier si l'entreprise a une restriction sur ce plan
  SELECT 
    EXISTS (
      SELECT 1 FROM company_plan_restrictions
      WHERE company_id = NEW.company_id
      AND restricted_plan_id = NEW.plan_id
    ),
    cpr.reason,
    sp.name
  INTO v_is_restricted, v_restriction_reason, v_min_required_plan_name
  FROM company_plan_restrictions cpr
  LEFT JOIN subscription_plans sp ON sp.id = cpr.minimum_required_plan_id
  WHERE cpr.company_id = NEW.company_id
  AND cpr.restricted_plan_id = NEW.plan_id
  LIMIT 1;

  -- Bloquer si le plan est explicitement restreint
  IF v_is_restricted THEN
    RAISE EXCEPTION 'Plan % bloqué pour cette entreprise. Raison: %. Plan minimum requis: %', 
      v_plan_name, v_restriction_reason, COALESCE(v_min_required_plan_name, 'Business ou supérieur')
      USING HINT = 'Veuillez choisir un plan supérieur adapté à votre nombre d''utilisateurs';
  END IF;

  -- Vérifier si le nombre d'utilisateurs actuels dépasse la limite du plan
  IF v_current_users > v_plan_max_users THEN
    RAISE EXCEPTION 'Le plan % ne peut pas accueillir vos % utilisateurs (limite: %). Veuillez choisir un plan supérieur.', 
      v_plan_name, v_current_users, v_plan_max_users
      USING HINT = 'Nombre d''utilisateurs actuels: ' || v_current_users || '. Choisissez un plan avec au moins cette capacité.';
  END IF;

  RETURN NEW;
END;
$$;

-- Trigger pour vérifier avant création/modification d'abonnement
DROP TRIGGER IF EXISTS validate_plan_subscription_trigger ON company_subscriptions;
CREATE TRIGGER validate_plan_subscription_trigger
  BEFORE INSERT OR UPDATE ON company_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION check_plan_subscription_allowed();

-- Bloquer EASY LINK GUINEA du plan Connect
INSERT INTO company_plan_restrictions (company_id, restricted_plan_id, reason, minimum_required_plan_id)
SELECT 
  '4d9ec866-cf4f-49e4-8373-bba431e921cb' as company_id,
  (SELECT id FROM subscription_plans WHERE name = 'Connect') as restricted_plan_id,
  'Entreprise avec 7 utilisateurs, dépassement de la limite de 5 utilisateurs du plan Connect' as reason,
  (SELECT id FROM subscription_plans WHERE name = 'Business') as minimum_required_plan_id
WHERE NOT EXISTS (
  SELECT 1 FROM company_plan_restrictions
  WHERE company_id = '4d9ec866-cf4f-49e4-8373-bba431e921cb'
  AND restricted_plan_id = (SELECT id FROM subscription_plans WHERE name = 'Connect')
);

-- Fonction pour ajouter une restriction de plan pour une entreprise
CREATE OR REPLACE FUNCTION add_plan_restriction(
  p_company_id uuid,
  p_restricted_plan_name text,
  p_reason text,
  p_minimum_required_plan_name text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_restricted_plan_id uuid;
  v_min_plan_id uuid;
BEGIN
  -- Récupérer l'ID du plan restreint
  SELECT id INTO v_restricted_plan_id
  FROM subscription_plans
  WHERE name = p_restricted_plan_name;

  IF v_restricted_plan_id IS NULL THEN
    RAISE EXCEPTION 'Plan % non trouvé', p_restricted_plan_name;
  END IF;

  -- Récupérer l'ID du plan minimum requis si fourni
  IF p_minimum_required_plan_name IS NOT NULL THEN
    SELECT id INTO v_min_plan_id
    FROM subscription_plans
    WHERE name = p_minimum_required_plan_name;
  END IF;

  -- Insérer la restriction
  INSERT INTO company_plan_restrictions (company_id, restricted_plan_id, reason, minimum_required_plan_id)
  VALUES (p_company_id, v_restricted_plan_id, p_reason, v_min_plan_id)
  ON CONFLICT (company_id, restricted_plan_id) DO UPDATE
  SET reason = EXCLUDED.reason,
      minimum_required_plan_id = EXCLUDED.minimum_required_plan_id;
END;
$$;

-- Fonction pour obtenir les plans autorisés pour une entreprise
CREATE OR REPLACE FUNCTION get_allowed_plans_for_company(p_company_id uuid)
RETURNS TABLE(
  plan_id uuid,
  plan_name text,
  max_employees integer,
  is_allowed boolean,
  restriction_reason text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_current_users integer;
BEGIN
  -- Compter les utilisateurs actuels
  SELECT COUNT(*) INTO v_current_users
  FROM profiles
  WHERE company_id = p_company_id;

  RETURN QUERY
  SELECT 
    sp.id,
    sp.name,
    sp.max_employees,
    (
      sp.max_employees >= v_current_users 
      AND NOT EXISTS (
        SELECT 1 FROM company_plan_restrictions cpr
        WHERE cpr.company_id = p_company_id
        AND cpr.restricted_plan_id = sp.id
      )
    ) as is_allowed,
    cpr.reason
  FROM subscription_plans sp
  LEFT JOIN company_plan_restrictions cpr ON cpr.restricted_plan_id = sp.id AND cpr.company_id = p_company_id
  WHERE sp.name != 'Free'
  ORDER BY sp.max_employees ASC;
END;
$$;
