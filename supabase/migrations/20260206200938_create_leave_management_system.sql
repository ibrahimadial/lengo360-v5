/*
  # Système de gestion des congés

  1. Nouvelles tables
    - `employee_leave_balance` : Solde de congés par employé et par année
      - `employee_id` (référence vers employees)
      - `year` (année fiscale)
      - `leave_entitlement` (droit en jours, décimales autorisées)
      - `leave_taken` (pris en jours, décimales autorisées)
      - `leave_balance` (calculé automatiquement : droit - pris)
      
    - `leave_history` : Historique détaillé des congés
      - `employee_id` (référence vers employees)
      - `leave_type` (type de congé)
      - `start_date` (date de début)
      - `end_date` (date de fin)
      - `duration_days` (durée en jours avec décimales, ex: 3.50)
      - `status` (en attente, approuvé, refusé)
      - `reason` (motif)
      - `approved_by` (approuvé par)
      - `approval_date` (date d'approbation)
      
    - `leave_adjustments` : Journal des ajustements manuels
      - `employee_id`
      - `adjustment_type` (ajout ou retrait)
      - `amount` (montant en jours)
      - `reason` (raison de l'ajustement)
      - `adjusted_by` (qui a fait l'ajustement)
      
  2. Colonnes ajoutées aux bulletins de paie
    - `leave_entitlement` : Droit aux congés
    - `leave_taken` : Congés pris
    - `leave_balance` : Solde restant
    - `unpaid_leave_deduction` : Retenue pour congés non payés

  3. Sécurité
    - RLS activé sur toutes les tables
    - Accès limité par entreprise
*/

-- Table pour le solde de congés par employé
CREATE TABLE IF NOT EXISTS employee_leave_balance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  year integer NOT NULL,
  leave_entitlement numeric(5,2) NOT NULL DEFAULT 0.00,
  leave_taken numeric(5,2) NOT NULL DEFAULT 0.00,
  leave_balance numeric(5,2) GENERATED ALWAYS AS (leave_entitlement - leave_taken) STORED,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(employee_id, year)
);

ALTER TABLE employee_leave_balance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage leave balance in their company"
  ON employee_leave_balance FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_employee_leave_balance_employee ON employee_leave_balance(employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_leave_balance_year ON employee_leave_balance(year);

-- Table pour l'historique des congés
CREATE TABLE IF NOT EXISTS leave_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  leave_type text NOT NULL CHECK (leave_type IN (
    'annual_leave', 'sick_leave', 'unpaid_leave', 'maternity_leave', 
    'paternity_leave', 'study_leave', 'compassionate_leave', 'other'
  )),
  start_date date NOT NULL,
  end_date date NOT NULL,
  duration_days numeric(5,2) NOT NULL,
  is_half_day boolean DEFAULT false,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  reason text,
  approved_by uuid REFERENCES profiles(id),
  approval_date timestamptz,
  rejection_reason text,
  affects_salary boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE leave_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage leave history in their company"
  ON leave_history FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_leave_history_employee ON leave_history(employee_id);
CREATE INDEX IF NOT EXISTS idx_leave_history_dates ON leave_history(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_leave_history_status ON leave_history(status);

-- Table pour les ajustements manuels
CREATE TABLE IF NOT EXISTS leave_adjustments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  year integer NOT NULL,
  adjustment_type text NOT NULL CHECK (adjustment_type IN ('add', 'subtract')),
  amount numeric(5,2) NOT NULL,
  reason text NOT NULL,
  adjusted_by uuid NOT NULL REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE leave_adjustments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage leave adjustments in their company"
  ON leave_adjustments FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_leave_adjustments_employee ON leave_adjustments(employee_id);

-- Ajouter les colonnes de congés aux bulletins de paie
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payroll_slips' AND column_name = 'leave_entitlement'
  ) THEN
    ALTER TABLE payroll_slips ADD COLUMN leave_entitlement numeric(5,2) DEFAULT 0.00;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payroll_slips' AND column_name = 'leave_taken'
  ) THEN
    ALTER TABLE payroll_slips ADD COLUMN leave_taken numeric(5,2) DEFAULT 0.00;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payroll_slips' AND column_name = 'leave_balance'
  ) THEN
    ALTER TABLE payroll_slips ADD COLUMN leave_balance numeric(5,2) DEFAULT 0.00;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payroll_slips' AND column_name = 'unpaid_leave_days'
  ) THEN
    ALTER TABLE payroll_slips ADD COLUMN unpaid_leave_days numeric(5,2) DEFAULT 0.00;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payroll_slips' AND column_name = 'unpaid_leave_deduction'
  ) THEN
    ALTER TABLE payroll_slips ADD COLUMN unpaid_leave_deduction numeric(15,2) DEFAULT 0.00;
  END IF;
END $$;

-- Fonction pour mettre à jour automatiquement le solde lors de l'approbation d'un congé
CREATE OR REPLACE FUNCTION update_leave_balance_on_approval()
RETURNS TRIGGER AS $$
BEGIN
  -- Si le congé est approuvé, mettre à jour le solde
  IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
    -- Mettre à jour ou créer le solde pour l'année du congé
    INSERT INTO employee_leave_balance (
      company_id, 
      employee_id, 
      year, 
      leave_taken
    )
    VALUES (
      NEW.company_id,
      NEW.employee_id,
      EXTRACT(YEAR FROM NEW.start_date)::integer,
      NEW.duration_days
    )
    ON CONFLICT (employee_id, year)
    DO UPDATE SET 
      leave_taken = employee_leave_balance.leave_taken + NEW.duration_days,
      updated_at = now();
  END IF;
  
  -- Si le congé est annulé, soustraire du solde
  IF NEW.status = 'cancelled' AND OLD.status = 'approved' THEN
    UPDATE employee_leave_balance
    SET 
      leave_taken = GREATEST(0, leave_taken - NEW.duration_days),
      updated_at = now()
    WHERE employee_id = NEW.employee_id 
      AND year = EXTRACT(YEAR FROM NEW.start_date)::integer;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer le trigger
DROP TRIGGER IF EXISTS trigger_update_leave_balance ON leave_history;
CREATE TRIGGER trigger_update_leave_balance
  AFTER UPDATE ON leave_history
  FOR EACH ROW
  EXECUTE FUNCTION update_leave_balance_on_approval();

-- Fonction pour calculer les jours ouvrés entre deux dates (exclut samedi et dimanche)
CREATE OR REPLACE FUNCTION calculate_working_days(start_date date, end_date date)
RETURNS numeric AS $$
DECLARE
  working_days numeric := 0;
  iter_date date := start_date;
BEGIN
  WHILE iter_date <= end_date LOOP
    -- Exclure samedi (6) et dimanche (0)
    IF EXTRACT(DOW FROM iter_date) NOT IN (0, 6) THEN
      working_days := working_days + 1;
    END IF;
    iter_date := iter_date + INTERVAL '1 day';
  END LOOP;
  
  RETURN working_days;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Fonction pour appliquer un ajustement manuel
CREATE OR REPLACE FUNCTION apply_leave_adjustment(
  p_employee_id uuid,
  p_year integer,
  p_adjustment_type text,
  p_amount numeric,
  p_reason text,
  p_adjusted_by uuid
)
RETURNS void AS $$
DECLARE
  v_company_id uuid;
BEGIN
  -- Récupérer l'ID de l'entreprise
  SELECT company_id INTO v_company_id
  FROM employees
  WHERE id = p_employee_id;
  
  -- Enregistrer l'ajustement
  INSERT INTO leave_adjustments (
    company_id,
    employee_id,
    year,
    adjustment_type,
    amount,
    reason,
    adjusted_by
  ) VALUES (
    v_company_id,
    p_employee_id,
    p_year,
    p_adjustment_type,
    p_amount,
    p_reason,
    p_adjusted_by
  );
  
  -- Mettre à jour le solde
  IF p_adjustment_type = 'add' THEN
    INSERT INTO employee_leave_balance (
      company_id,
      employee_id,
      year,
      leave_entitlement
    ) VALUES (
      v_company_id,
      p_employee_id,
      p_year,
      p_amount
    )
    ON CONFLICT (employee_id, year)
    DO UPDATE SET 
      leave_entitlement = employee_leave_balance.leave_entitlement + p_amount,
      updated_at = now();
  ELSE
    UPDATE employee_leave_balance
    SET 
      leave_entitlement = GREATEST(0, leave_entitlement - p_amount),
      updated_at = now()
    WHERE employee_id = p_employee_id 
      AND year = p_year;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer des vues pour faciliter les requêtes
CREATE OR REPLACE VIEW employee_leave_summary AS
SELECT 
  e.id as employee_id,
  e.company_id,
  e.first_name,
  e.last_name,
  e.employee_number,
  elb.year,
  COALESCE(elb.leave_entitlement, 0.00) as leave_entitlement,
  COALESCE(elb.leave_taken, 0.00) as leave_taken,
  COALESCE(elb.leave_balance, 0.00) as leave_balance,
  CASE 
    WHEN COALESCE(elb.leave_balance, 0.00) < 0 THEN true
    ELSE false
  END as has_negative_balance
FROM employees e
LEFT JOIN employee_leave_balance elb ON e.id = elb.employee_id
WHERE e.status = 'active';

-- Trigger pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_employee_leave_balance_updated_at ON employee_leave_balance;
CREATE TRIGGER update_employee_leave_balance_updated_at
  BEFORE UPDATE ON employee_leave_balance
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_leave_history_updated_at ON leave_history;
CREATE TRIGGER update_leave_history_updated_at
  BEFORE UPDATE ON leave_history
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
