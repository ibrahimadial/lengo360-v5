/*
  # Système de configuration des tranches RTS (Retenue à la Source)

  1. Nouvelles Tables
    - `rts_tax_brackets`
      - `id` (uuid, primary key)
      - `company_id` (uuid, référence à companies)
      - `bracket_name` (text) - Nom de la tranche (ex: "Tranche 1")
      - `min_amount` (numeric) - Montant minimum de la tranche
      - `max_amount` (numeric) - Montant maximum (null pour tranche illimitée)
      - `rate` (numeric) - Taux d'imposition (5, 8, 10, 15, 20)
      - `order_index` (integer) - Ordre d'application des tranches
      - `active` (boolean) - Tranche active ou non
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Données par défaut
    - Insertion des tranches RTS standard guinéennes pour chaque entreprise

  3. Sécurité
    - Enable RLS
    - Policies pour lecture/écriture par entreprise
*/

-- Créer la table des tranches RTS
CREATE TABLE IF NOT EXISTS rts_tax_brackets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  bracket_name text NOT NULL,
  min_amount numeric(15,2) NOT NULL DEFAULT 0,
  max_amount numeric(15,2),
  rate numeric(5,2) NOT NULL,
  order_index integer NOT NULL DEFAULT 1,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_rts_brackets_company ON rts_tax_brackets(company_id);
CREATE INDEX IF NOT EXISTS idx_rts_brackets_order ON rts_tax_brackets(company_id, order_index);

-- Enable RLS
ALTER TABLE rts_tax_brackets ENABLE ROW LEVEL SECURITY;

-- Policies RLS
CREATE POLICY "Users can view their company tax brackets"
  ON rts_tax_brackets FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Admins can insert tax brackets"
  ON rts_tax_brackets FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Admins can update tax brackets"
  ON rts_tax_brackets FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Admins can delete tax brackets"
  ON rts_tax_brackets FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Fonction pour créer les tranches RTS par défaut pour une entreprise
CREATE OR REPLACE FUNCTION create_default_rts_brackets(p_company_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Vérifier si l'entreprise a déjà des tranches
  IF NOT EXISTS (
    SELECT 1 FROM rts_tax_brackets WHERE company_id = p_company_id
  ) THEN
    -- Insérer les tranches par défaut (barème guinéen standard)
    INSERT INTO rts_tax_brackets (company_id, bracket_name, min_amount, max_amount, rate, order_index)
    VALUES
      (p_company_id, 'Tranche 1 - RTS 5%', 0, 1000000, 5.00, 1),
      (p_company_id, 'Tranche 2 - RTS 8%', 1000001, 2000000, 8.00, 2),
      (p_company_id, 'Tranche 3 - RTS 10%', 2000001, 4000000, 10.00, 3),
      (p_company_id, 'Tranche 4 - RTS 15%', 4000001, 8000000, 15.00, 4),
      (p_company_id, 'Tranche 5 - RTS 20%', 8000001, NULL, 20.00, 5);
  END IF;
END;
$$;

-- Créer les tranches par défaut pour toutes les entreprises existantes
DO $$
DECLARE
  company_record RECORD;
BEGIN
  FOR company_record IN SELECT id FROM companies
  LOOP
    PERFORM create_default_rts_brackets(company_record.id);
  END LOOP;
END;
$$;

-- Trigger pour créer automatiquement les tranches lors de la création d'une entreprise
CREATE OR REPLACE FUNCTION trigger_create_default_rts_brackets()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  PERFORM create_default_rts_brackets(NEW.id);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_company_created_rts_brackets
  AFTER INSERT ON companies
  FOR EACH ROW
  EXECUTE FUNCTION trigger_create_default_rts_brackets();

-- Fonction pour calculer le RTS par tranches
CREATE OR REPLACE FUNCTION calculate_rts_by_brackets(
  p_company_id uuid,
  p_taxable_income numeric
)
RETURNS TABLE (
  bracket_name text,
  rate numeric,
  taxable_amount numeric,
  tax_amount numeric
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  bracket_record RECORD;
  remaining_income numeric := p_taxable_income;
  bracket_taxable numeric;
BEGIN
  -- Parcourir toutes les tranches actives par ordre
  FOR bracket_record IN
    SELECT *
    FROM rts_tax_brackets
    WHERE company_id = p_company_id AND active = true
    ORDER BY order_index
  LOOP
    IF remaining_income <= 0 THEN
      EXIT;
    END IF;

    -- Calculer le montant imposable pour cette tranche
    IF bracket_record.max_amount IS NULL THEN
      -- Dernière tranche sans limite
      bracket_taxable := remaining_income;
    ELSE
      -- Tranche avec limite
      bracket_taxable := LEAST(
        remaining_income,
        bracket_record.max_amount - bracket_record.min_amount + 1
      );
    END IF;

    -- Retourner les détails de cette tranche
    RETURN QUERY SELECT
      bracket_record.bracket_name,
      bracket_record.rate,
      bracket_taxable,
      ROUND(bracket_taxable * bracket_record.rate / 100, 2);

    remaining_income := remaining_income - bracket_taxable;
  END LOOP;
END;
$$;

-- Trigger pour updated_at
CREATE OR REPLACE FUNCTION update_rts_brackets_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER rts_brackets_updated_at
  BEFORE UPDATE ON rts_tax_brackets
  FOR EACH ROW
  EXECUTE FUNCTION update_rts_brackets_updated_at();
