/*
  # Système de codes promo pour abonnements

  1. Nouvelles Tables
    - `promo_codes`
      - `id` (uuid, primary key)
      - `code` (text, unique) - Code promo (ex: WINTER2026)
      - `description` (text) - Description du code
      - `discount_type` (text) - Type de réduction: 'percentage' ou 'fixed_amount'
      - `discount_value` (numeric) - Valeur de la réduction
      - `valid_from` (timestamptz) - Date de début de validité
      - `valid_until` (timestamptz) - Date de fin de validité
      - `max_uses` (integer) - Nombre maximum d'utilisations (null = illimité)
      - `current_uses` (integer) - Nombre d'utilisations actuelles
      - `min_purchase_amount` (numeric) - Montant minimum d'achat
      - `applicable_plans` (uuid[]) - Plans concernés (null = tous)
      - `is_active` (boolean) - Statut actif/inactif
      - `is_for_renewal` (boolean) - Uniquement pour les réabonnements
      - `is_for_new_subscription` (boolean) - Uniquement pour les nouveaux abonnements
      - `created_by` (uuid) - Admin qui a créé le code
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `promo_code_usage`
      - `id` (uuid, primary key)
      - `promo_code_id` (uuid) - Référence au code promo
      - `company_id` (uuid) - Entreprise qui a utilisé le code
      - `subscription_payment_id` (uuid) - Paiement d'abonnement concerné
      - `original_amount` (numeric) - Montant original
      - `discount_amount` (numeric) - Montant de la réduction
      - `final_amount` (numeric) - Montant final après réduction
      - `used_at` (timestamptz)

  2. Sécurité
    - RLS désactivé pour les tables promo (gestion portal admin)
    - Validation des codes via fonction sécurisée

  3. Fonctionnalités
    - Codes avec expiration
    - Limitation d'utilisation
    - Réductions en pourcentage ou montant fixe
    - Montant minimum d'achat
    - Restriction par plan
    - Distinction nouveaux abonnements / réabonnements
*/

-- Table des codes promo
CREATE TABLE IF NOT EXISTS promo_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  description text,
  discount_type text NOT NULL CHECK (discount_type IN ('percentage', 'fixed_amount')),
  discount_value numeric NOT NULL CHECK (discount_value > 0),
  valid_from timestamptz NOT NULL DEFAULT now(),
  valid_until timestamptz NOT NULL,
  max_uses integer CHECK (max_uses > 0),
  current_uses integer NOT NULL DEFAULT 0,
  min_purchase_amount numeric DEFAULT 0,
  applicable_plans uuid[],
  is_active boolean NOT NULL DEFAULT true,
  is_for_renewal boolean NOT NULL DEFAULT false,
  is_for_new_subscription boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES platform_admins(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Table de suivi d'utilisation des codes promo
CREATE TABLE IF NOT EXISTS promo_code_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  promo_code_id uuid NOT NULL REFERENCES promo_codes(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  subscription_payment_id uuid REFERENCES subscription_payments(id),
  original_amount numeric NOT NULL,
  discount_amount numeric NOT NULL,
  final_amount numeric NOT NULL,
  used_at timestamptz DEFAULT now()
);

-- Désactiver RLS pour le portail admin
ALTER TABLE promo_codes DISABLE ROW LEVEL SECURITY;
ALTER TABLE promo_code_usage DISABLE ROW LEVEL SECURITY;

-- Index pour les recherches
CREATE INDEX IF NOT EXISTS idx_promo_codes_code ON promo_codes(code);
CREATE INDEX IF NOT EXISTS idx_promo_codes_active ON promo_codes(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_promo_codes_validity ON promo_codes(valid_from, valid_until);
CREATE INDEX IF NOT EXISTS idx_promo_code_usage_company ON promo_code_usage(company_id);
CREATE INDEX IF NOT EXISTS idx_promo_code_usage_promo_code ON promo_code_usage(promo_code_id);

-- Fonction pour valider un code promo
CREATE OR REPLACE FUNCTION validate_promo_code(
  p_code text,
  p_company_id uuid,
  p_plan_id uuid,
  p_amount numeric,
  p_is_renewal boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_promo_code promo_codes%ROWTYPE;
  v_discount_amount numeric;
  v_final_amount numeric;
  v_company_usage_count integer;
BEGIN
  -- Récupérer le code promo
  SELECT * INTO v_promo_code
  FROM promo_codes
  WHERE UPPER(code) = UPPER(p_code)
    AND is_active = true
    AND valid_from <= now()
    AND valid_until >= now();

  -- Vérifier si le code existe
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error', 'Code promo invalide ou expiré'
    );
  END IF;

  -- Vérifier si c'est pour un réabonnement
  IF p_is_renewal AND NOT v_promo_code.is_for_renewal THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error', 'Ce code n''est pas valide pour les réabonnements'
    );
  END IF;

  -- Vérifier si c'est pour un nouveau abonnement
  IF NOT p_is_renewal AND NOT v_promo_code.is_for_new_subscription THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error', 'Ce code n''est pas valide pour les nouveaux abonnements'
    );
  END IF;

  -- Vérifier le montant minimum
  IF p_amount < v_promo_code.min_purchase_amount THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error', 'Montant minimum requis: ' || v_promo_code.min_purchase_amount
    );
  END IF;

  -- Vérifier si le plan est applicable
  IF v_promo_code.applicable_plans IS NOT NULL 
     AND NOT (p_plan_id = ANY(v_promo_code.applicable_plans)) THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error', 'Ce code n''est pas valide pour ce plan'
    );
  END IF;

  -- Vérifier le nombre d'utilisations maximum
  IF v_promo_code.max_uses IS NOT NULL 
     AND v_promo_code.current_uses >= v_promo_code.max_uses THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error', 'Ce code a atteint sa limite d''utilisation'
    );
  END IF;

  -- Vérifier si l'entreprise a déjà utilisé ce code
  SELECT COUNT(*) INTO v_company_usage_count
  FROM promo_code_usage
  WHERE promo_code_id = v_promo_code.id
    AND company_id = p_company_id;

  IF v_company_usage_count > 0 THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error', 'Vous avez déjà utilisé ce code promo'
    );
  END IF;

  -- Calculer la réduction
  IF v_promo_code.discount_type = 'percentage' THEN
    v_discount_amount := p_amount * (v_promo_code.discount_value / 100);
  ELSE
    v_discount_amount := v_promo_code.discount_value;
  END IF;

  -- S'assurer que la réduction ne dépasse pas le montant
  IF v_discount_amount > p_amount THEN
    v_discount_amount := p_amount;
  END IF;

  v_final_amount := p_amount - v_discount_amount;

  -- Retourner les détails de la réduction
  RETURN jsonb_build_object(
    'valid', true,
    'promo_code_id', v_promo_code.id,
    'original_amount', p_amount,
    'discount_amount', v_discount_amount,
    'final_amount', v_final_amount,
    'discount_type', v_promo_code.discount_type,
    'discount_value', v_promo_code.discount_value,
    'description', v_promo_code.description
  );
END;
$$;

-- Fonction pour appliquer un code promo
CREATE OR REPLACE FUNCTION apply_promo_code(
  p_code text,
  p_company_id uuid,
  p_plan_id uuid,
  p_amount numeric,
  p_subscription_payment_id uuid DEFAULT NULL,
  p_is_renewal boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_validation jsonb;
  v_promo_code_id uuid;
BEGIN
  -- Valider le code
  v_validation := validate_promo_code(p_code, p_company_id, p_plan_id, p_amount, p_is_renewal);

  -- Si invalide, retourner l'erreur
  IF NOT (v_validation->>'valid')::boolean THEN
    RETURN v_validation;
  END IF;

  v_promo_code_id := (v_validation->>'promo_code_id')::uuid;

  -- Enregistrer l'utilisation
  INSERT INTO promo_code_usage (
    promo_code_id,
    company_id,
    subscription_payment_id,
    original_amount,
    discount_amount,
    final_amount
  ) VALUES (
    v_promo_code_id,
    p_company_id,
    p_subscription_payment_id,
    (v_validation->>'original_amount')::numeric,
    (v_validation->>'discount_amount')::numeric,
    (v_validation->>'final_amount')::numeric
  );

  -- Incrémenter le compteur d'utilisation
  UPDATE promo_codes
  SET current_uses = current_uses + 1,
      updated_at = now()
  WHERE id = v_promo_code_id;

  RETURN v_validation;
END;
$$;

-- Trigger pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_promo_codes_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_promo_codes_updated_at
  BEFORE UPDATE ON promo_codes
  FOR EACH ROW
  EXECUTE FUNCTION update_promo_codes_updated_at();

-- Insérer quelques codes promo d'exemple
INSERT INTO promo_codes (
  code,
  description,
  discount_type,
  discount_value,
  valid_from,
  valid_until,
  max_uses,
  is_for_renewal,
  is_for_new_subscription
) VALUES
  (
    'WELCOME2026',
    'Bienvenue ! 20% de réduction sur votre premier abonnement',
    'percentage',
    20,
    now(),
    now() + interval '6 months',
    NULL,
    false,
    true
  ),
  (
    'FIDELITE50',
    'Fidélité récompensée - 50% sur votre réabonnement',
    'percentage',
    50,
    now(),
    now() + interval '1 year',
    100,
    true,
    false
  ),
  (
    'PROMO10K',
    'Réduction de 10 000 GNF sur tout abonnement',
    'fixed_amount',
    10000,
    now(),
    now() + interval '3 months',
    50,
    true,
    true
  );
