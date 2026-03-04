/*
  # Create Payroll Allowances and Bonuses System

  1. New Tables
    - `payroll_allowance_types` - Catalogue des types d'indemnités et primes
    - `payroll_slip_items` - Lignes détaillées du bulletin de paie
    - Mise à jour de `payroll_slips` avec colonnes supplémentaires

  2. Types d'éléments de paie
    - Indemnités: logement, transport, etc.
    - Primes: repas, efficacité, ancienneté, etc.
    - Heures supplémentaires: jour, nuit, jours fériés avec différents taux
    - Cotisations sociales détaillées

  3. Security
    - Enable RLS sur toutes les tables
    - Policies pour accès par entreprise
*/

-- Table des types d'indemnités et primes (catalogue)
CREATE TABLE IF NOT EXISTS payroll_allowance_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE,
  code text NOT NULL,
  name text NOT NULL,
  category text NOT NULL CHECK (category IN ('allowance', 'bonus', 'overtime', 'deduction')),
  description text,
  is_taxable boolean DEFAULT true,
  is_subject_to_cnss boolean DEFAULT true,
  default_amount numeric DEFAULT 0,
  calculation_type text CHECK (calculation_type IN ('fixed', 'percentage', 'hourly')),
  is_active boolean DEFAULT true,
  is_system boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, code)
);

-- Inserer les types standard d'indemnités et primes
INSERT INTO payroll_allowance_types (company_id, code, name, category, is_taxable, is_subject_to_cnss, calculation_type, is_system) VALUES
  -- Indemnités
  (NULL, 'IND_LOGEMENT', 'Indemnité de logement', 'allowance', true, true, 'fixed', true),
  (NULL, 'IND_TRANSPORT', 'Indemnité de transport', 'allowance', true, true, 'fixed', true),
  (NULL, 'IND_FONCTION', 'Indemnité de fonction', 'allowance', true, true, 'fixed', true),
  (NULL, 'IND_RESPONSABILITE', 'Indemnité de responsabilité', 'allowance', true, true, 'fixed', true),
  (NULL, 'IND_DEPLACEMENT', 'Indemnité de déplacement', 'allowance', true, true, 'fixed', true),
  (NULL, 'IND_REPRESENTATION', 'Indemnité de représentation', 'allowance', true, true, 'fixed', true),
  (NULL, 'IND_CONGES', 'Indemnité de congés', 'allowance', true, true, 'fixed', true),
  
  -- Primes
  (NULL, 'PRIME_REPAS', 'Prime de repas', 'bonus', true, true, 'fixed', true),
  (NULL, 'PRIME_EFFICACITE', 'Prime d''efficacité', 'bonus', true, true, 'fixed', true),
  (NULL, 'PRIME_ANCIENNETE', 'Prime d''ancienneté', 'bonus', true, true, 'percentage', true),
  (NULL, 'PRIME_RENDEMENT', 'Prime de rendement', 'bonus', true, true, 'fixed', true),
  (NULL, 'PRIME_ASSIDUITE', 'Prime d''assiduité', 'bonus', true, true, 'fixed', true),
  (NULL, 'PRIME_RISQUE', 'Prime de risque', 'bonus', true, true, 'fixed', true),
  (NULL, 'PRIME_SUJECTION', 'Prime de sujétion', 'bonus', true, true, 'fixed', true),
  (NULL, 'PRIME_13EME_MOIS', 'Prime de 13ème mois', 'bonus', true, true, 'fixed', true),
  (NULL, 'PRIME_GRATIFICATION', 'Prime de gratification', 'bonus', true, true, 'fixed', true),
  
  -- Heures supplémentaires
  (NULL, 'HS_JOUR_20', 'Heures supp. de jour (20%)', 'overtime', true, true, 'hourly', true),
  (NULL, 'HS_JOUR_30', 'Heures supp. de jour (30%)', 'overtime', true, true, 'hourly', true),
  (NULL, 'HS_JOUR_60', 'Heures supp. de jour (60%)', 'overtime', true, true, 'hourly', true),
  (NULL, 'HS_NUIT_20', 'Heures de nuit (20%)', 'overtime', true, true, 'hourly', true),
  (NULL, 'HS_NUIT_30', 'Heures de nuit (30%)', 'overtime', true, true, 'hourly', true),
  (NULL, 'HS_NUIT_60', 'Heures de nuit (60%)', 'overtime', true, true, 'hourly', true),
  (NULL, 'HS_FERIE_60', 'Heures jour férié (60%)', 'overtime', true, true, 'hourly', true),
  (NULL, 'HS_FERIE_100', 'Heures jour férié (100%)', 'overtime', true, true, 'hourly', true),
  
  -- Retenues
  (NULL, 'RET_AVANCE', 'Retenue sur avance', 'deduction', false, false, 'fixed', true),
  (NULL, 'RET_ABSENCE', 'Retenue pour absence', 'deduction', false, false, 'fixed', true),
  (NULL, 'RET_PRET', 'Remboursement de prêt', 'deduction', false, false, 'fixed', true),
  (NULL, 'RET_AUTRE', 'Autre retenue', 'deduction', false, false, 'fixed', true);

ALTER TABLE payroll_allowance_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view allowance types"
  ON payroll_allowance_types FOR SELECT
  TO authenticated
  USING (
    company_id IS NULL OR 
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Users can manage company allowance types"
  ON payroll_allowance_types FOR ALL
  TO authenticated
  USING (
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  )
  WITH CHECK (
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  );

-- Table des lignes de détail du bulletin de paie
CREATE TABLE IF NOT EXISTS payroll_slip_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payroll_slip_id uuid REFERENCES payroll_slips(id) ON DELETE CASCADE NOT NULL,
  allowance_type_id uuid REFERENCES payroll_allowance_types(id),
  code text NOT NULL,
  name text NOT NULL,
  category text NOT NULL CHECK (category IN ('allowance', 'bonus', 'overtime', 'deduction', 'social_charge')),
  quantity numeric DEFAULT 1,
  rate numeric DEFAULT 0,
  amount numeric NOT NULL DEFAULT 0,
  is_taxable boolean DEFAULT true,
  is_subject_to_cnss boolean DEFAULT true,
  employee_amount numeric DEFAULT 0,
  employer_amount numeric DEFAULT 0,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE payroll_slip_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view slip items"
  ON payroll_slip_items FOR SELECT
  TO authenticated
  USING (
    payroll_slip_id IN (
      SELECT id FROM payroll_slips 
      WHERE company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );

CREATE POLICY "Users can manage slip items"
  ON payroll_slip_items FOR ALL
  TO authenticated
  USING (
    payroll_slip_id IN (
      SELECT id FROM payroll_slips 
      WHERE company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  )
  WITH CHECK (
    payroll_slip_id IN (
      SELECT id FROM payroll_slips 
      WHERE company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );

-- Ajouter colonnes supplémentaires à payroll_slips
DO $$
BEGIN
  -- Informations employé supplémentaires
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'employee_cnss') THEN
    ALTER TABLE payroll_slips ADD COLUMN employee_cnss text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'hourly_rate') THEN
    ALTER TABLE payroll_slips ADD COLUMN hourly_rate numeric DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'seniority_years') THEN
    ALTER TABLE payroll_slips ADD COLUMN seniority_years numeric DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'hire_date') THEN
    ALTER TABLE payroll_slips ADD COLUMN hire_date date;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'employee_phone') THEN
    ALTER TABLE payroll_slips ADD COLUMN employee_phone text;
  END IF;
  
  -- Totaux détaillés
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'total_allowances') THEN
    ALTER TABLE payroll_slips ADD COLUMN total_allowances numeric DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'total_bonuses') THEN
    ALTER TABLE payroll_slips ADD COLUMN total_bonuses numeric DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'total_overtime') THEN
    ALTER TABLE payroll_slips ADD COLUMN total_overtime numeric DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'total_deductions') THEN
    ALTER TABLE payroll_slips ADD COLUMN total_deductions numeric DEFAULT 0;
  END IF;
  
  -- Cotisations sociales détaillées
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'rts_5_percent') THEN
    ALTER TABLE payroll_slips ADD COLUMN rts_5_percent numeric DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'rts_8_percent') THEN
    ALTER TABLE payroll_slips ADD COLUMN rts_8_percent numeric DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'rts_10_percent') THEN
    ALTER TABLE payroll_slips ADD COLUMN rts_10_percent numeric DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'rts_15_percent') THEN
    ALTER TABLE payroll_slips ADD COLUMN rts_15_percent numeric DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'rts_20_percent') THEN
    ALTER TABLE payroll_slips ADD COLUMN rts_20_percent numeric DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'versement_forfaitaire') THEN
    ALTER TABLE payroll_slips ADD COLUMN versement_forfaitaire numeric DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'onfpp') THEN
    ALTER TABLE payroll_slips ADD COLUMN onfpp numeric DEFAULT 0;
  END IF;
  
  -- Informations de congés
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'leave_days_entitled') THEN
    ALTER TABLE payroll_slips ADD COLUMN leave_days_entitled numeric DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'leave_days_taken') THEN
    ALTER TABLE payroll_slips ADD COLUMN leave_days_taken numeric DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'leave_days_balance') THEN
    ALTER TABLE payroll_slips ADD COLUMN leave_days_balance numeric DEFAULT 0;
  END IF;
  
  -- Cumuls
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'cumul_gross_salaries') THEN
    ALTER TABLE payroll_slips ADD COLUMN cumul_gross_salaries numeric DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'cumul_net_salaries') THEN
    ALTER TABLE payroll_slips ADD COLUMN cumul_net_salaries numeric DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'cumul_normal_hours') THEN
    ALTER TABLE payroll_slips ADD COLUMN cumul_normal_hours numeric DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'cumul_overtime_hours') THEN
    ALTER TABLE payroll_slips ADD COLUMN cumul_overtime_hours numeric DEFAULT 0;
  END IF;
  
  -- Informations de paiement
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'bank_name') THEN
    ALTER TABLE payroll_slips ADD COLUMN bank_name text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'bank_account_number') THEN
    ALTER TABLE payroll_slips ADD COLUMN bank_account_number text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'payment_date') THEN
    ALTER TABLE payroll_slips ADD COLUMN payment_date date;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'period_start_date') THEN
    ALTER TABLE payroll_slips ADD COLUMN period_start_date date;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_slips' AND column_name = 'period_end_date') THEN
    ALTER TABLE payroll_slips ADD COLUMN period_end_date date;
  END IF;
END $$;

-- Indexes pour performance
CREATE INDEX IF NOT EXISTS idx_payroll_slip_items_slip ON payroll_slip_items(payroll_slip_id);
CREATE INDEX IF NOT EXISTS idx_payroll_slip_items_type ON payroll_slip_items(allowance_type_id);
CREATE INDEX IF NOT EXISTS idx_payroll_allowance_types_company ON payroll_allowance_types(company_id);
CREATE INDEX IF NOT EXISTS idx_payroll_allowance_types_category ON payroll_allowance_types(category);
