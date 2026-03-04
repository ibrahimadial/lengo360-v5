/*
  # Système de Gestion Budgétaire Complet

  1. Nouvelles Tables
    - budget_categories - Catégories budgétaires personnalisables
    - budgets - Budgets par période (mensuel, trimestriel, annuel)
    - budget_lines - Lignes budgétaires détaillées par catégorie
    - budget_allocations - Allocations par département/projet
    - budget_expenses - Dépenses réelles liées aux budgets
    - budget_forecasts - Prévisions budgétaires
    - budget_alerts - Alertes de dépassement budgétaire
    - budget_revisions - Historique des révisions budgétaires

  2. Sécurité
    - RLS activé sur toutes les tables
    - Accès basé sur company_id
    - Permissions pour les gestionnaires de budget

  3. Fonctionnalités
    - Gestion multi-périodes (mensuel, trimestriel, annuel)
    - Suivi en temps réel budget vs réalisé
    - Alertes automatiques de dépassement
    - Révisions et historique complet
    - Prévisions et analyses
*/

-- Catégories budgétaires
CREATE TABLE IF NOT EXISTS budget_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  code text NOT NULL,
  description text,
  parent_id uuid REFERENCES budget_categories(id) ON DELETE SET NULL,
  category_type text CHECK (category_type IN ('revenue', 'expense', 'investment')) NOT NULL,
  is_active boolean DEFAULT true,
  color text DEFAULT '#3b82f6',
  icon text,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, code)
);

-- Budgets principaux
CREATE TABLE IF NOT EXISTS budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  description text,
  fiscal_year integer NOT NULL,
  period_type text CHECK (period_type IN ('monthly', 'quarterly', 'annual')) NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  status text CHECK (status IN ('draft', 'active', 'closed', 'archived')) DEFAULT 'draft',
  total_allocated numeric(15,2) DEFAULT 0,
  total_spent numeric(15,2) DEFAULT 0,
  total_forecasted numeric(15,2) DEFAULT 0,
  currency text DEFAULT 'GNF',
  notes text,
  created_by uuid REFERENCES profiles(id),
  approved_by uuid REFERENCES profiles(id),
  approved_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Lignes budgétaires détaillées
CREATE TABLE IF NOT EXISTS budget_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_id uuid REFERENCES budgets(id) ON DELETE CASCADE NOT NULL,
  category_id uuid REFERENCES budget_categories(id) NOT NULL,
  name text NOT NULL,
  description text,
  allocated_amount numeric(15,2) NOT NULL DEFAULT 0,
  spent_amount numeric(15,2) DEFAULT 0,
  committed_amount numeric(15,2) DEFAULT 0,
  available_amount numeric(15,2) GENERATED ALWAYS AS (allocated_amount - spent_amount - committed_amount) STORED,
  forecasted_amount numeric(15,2),
  variance_amount numeric(15,2) GENERATED ALWAYS AS (allocated_amount - spent_amount) STORED,
  variance_percent numeric(5,2),
  notes text,
  is_locked boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Allocations par département/projet
CREATE TABLE IF NOT EXISTS budget_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_line_id uuid REFERENCES budget_lines(id) ON DELETE CASCADE NOT NULL,
  allocation_type text CHECK (allocation_type IN ('department', 'project', 'employee', 'custom')) NOT NULL,
  department_id uuid REFERENCES departments(id) ON DELETE SET NULL,
  project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
  employee_id uuid REFERENCES employees(id) ON DELETE SET NULL,
  reference_name text,
  allocated_amount numeric(15,2) NOT NULL DEFAULT 0,
  spent_amount numeric(15,2) DEFAULT 0,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Dépenses réelles
CREATE TABLE IF NOT EXISTS budget_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  budget_line_id uuid REFERENCES budget_lines(id) ON DELETE SET NULL,
  allocation_id uuid REFERENCES budget_allocations(id) ON DELETE SET NULL,
  expense_date date NOT NULL,
  description text NOT NULL,
  amount numeric(15,2) NOT NULL,
  expense_type text CHECK (expense_type IN ('actual', 'committed', 'forecasted')) DEFAULT 'actual',
  reference_type text,
  reference_id uuid,
  category_id uuid REFERENCES budget_categories(id),
  department_id uuid REFERENCES departments(id),
  project_id uuid REFERENCES projects(id),
  vendor_name text,
  receipt_url text,
  notes text,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Prévisions budgétaires
CREATE TABLE IF NOT EXISTS budget_forecasts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_id uuid REFERENCES budgets(id) ON DELETE CASCADE NOT NULL,
  budget_line_id uuid REFERENCES budget_lines(id) ON DELETE CASCADE,
  forecast_period date NOT NULL,
  forecasted_amount numeric(15,2) NOT NULL,
  confidence_level text CHECK (confidence_level IN ('low', 'medium', 'high')) DEFAULT 'medium',
  forecast_method text CHECK (forecast_method IN ('manual', 'historical', 'trend', 'seasonal')) DEFAULT 'manual',
  notes text,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Alertes budgétaires
CREATE TABLE IF NOT EXISTS budget_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  budget_line_id uuid REFERENCES budget_lines(id) ON DELETE CASCADE,
  allocation_id uuid REFERENCES budget_allocations(id) ON DELETE CASCADE,
  alert_type text CHECK (alert_type IN ('threshold', 'overspend', 'underutilization', 'forecast_variance')) NOT NULL,
  severity text CHECK (severity IN ('info', 'warning', 'critical')) DEFAULT 'warning',
  threshold_percent numeric(5,2),
  current_percent numeric(5,2),
  message text NOT NULL,
  is_read boolean DEFAULT false,
  notified_users uuid[],
  created_at timestamptz DEFAULT now(),
  resolved_at timestamptz
);

-- Historique des révisions
CREATE TABLE IF NOT EXISTS budget_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_id uuid REFERENCES budgets(id) ON DELETE CASCADE NOT NULL,
  budget_line_id uuid REFERENCES budget_lines(id) ON DELETE CASCADE,
  revision_type text CHECK (revision_type IN ('increase', 'decrease', 'reallocation', 'adjustment')) NOT NULL,
  previous_amount numeric(15,2),
  new_amount numeric(15,2),
  variance_amount numeric(15,2),
  reason text NOT NULL,
  justification text,
  approved_by uuid REFERENCES profiles(id),
  approved_at timestamptz,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_budget_categories_company ON budget_categories(company_id);
CREATE INDEX IF NOT EXISTS idx_budgets_company ON budgets(company_id);
CREATE INDEX IF NOT EXISTS idx_budgets_period ON budgets(period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_budget_lines_budget ON budget_lines(budget_id);
CREATE INDEX IF NOT EXISTS idx_budget_lines_category ON budget_lines(category_id);
CREATE INDEX IF NOT EXISTS idx_budget_allocations_line ON budget_allocations(budget_line_id);
CREATE INDEX IF NOT EXISTS idx_budget_allocations_dept ON budget_allocations(department_id);
CREATE INDEX IF NOT EXISTS idx_budget_expenses_company ON budget_expenses(company_id);
CREATE INDEX IF NOT EXISTS idx_budget_expenses_line ON budget_expenses(budget_line_id);
CREATE INDEX IF NOT EXISTS idx_budget_expenses_date ON budget_expenses(expense_date);
CREATE INDEX IF NOT EXISTS idx_budget_forecasts_budget ON budget_forecasts(budget_id);
CREATE INDEX IF NOT EXISTS idx_budget_alerts_company ON budget_alerts(company_id);
CREATE INDEX IF NOT EXISTS idx_budget_revisions_budget ON budget_revisions(budget_id);

-- RLS
ALTER TABLE budget_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_forecasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_revisions ENABLE ROW LEVEL SECURITY;

-- Policies pour budget_categories
CREATE POLICY "Users can view their company budget categories"
  ON budget_categories FOR SELECT
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can create budget categories"
  ON budget_categories FOR INSERT
  TO authenticated
  WITH CHECK (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can update their company budget categories"
  ON budget_categories FOR UPDATE
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can delete their company budget categories"
  ON budget_categories FOR DELETE
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Policies pour budgets
CREATE POLICY "Users can view their company budgets"
  ON budgets FOR SELECT
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can create budgets"
  ON budgets FOR INSERT
  TO authenticated
  WITH CHECK (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can update their company budgets"
  ON budgets FOR UPDATE
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can delete their company budgets"
  ON budgets FOR DELETE
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Policies pour budget_lines
CREATE POLICY "Users can view budget lines"
  ON budget_lines FOR SELECT
  TO authenticated
  USING (budget_id IN (SELECT id FROM budgets WHERE company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())));

CREATE POLICY "Users can create budget lines"
  ON budget_lines FOR INSERT
  TO authenticated
  WITH CHECK (budget_id IN (SELECT id FROM budgets WHERE company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())));

CREATE POLICY "Users can update budget lines"
  ON budget_lines FOR UPDATE
  TO authenticated
  USING (budget_id IN (SELECT id FROM budgets WHERE company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())));

CREATE POLICY "Users can delete budget lines"
  ON budget_lines FOR DELETE
  TO authenticated
  USING (budget_id IN (SELECT id FROM budgets WHERE company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())));

-- Policies pour budget_allocations
CREATE POLICY "Users can view budget allocations"
  ON budget_allocations FOR SELECT
  TO authenticated
  USING (budget_line_id IN (SELECT id FROM budget_lines WHERE budget_id IN (SELECT id FROM budgets WHERE company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()))));

CREATE POLICY "Users can create budget allocations"
  ON budget_allocations FOR INSERT
  TO authenticated
  WITH CHECK (budget_line_id IN (SELECT id FROM budget_lines WHERE budget_id IN (SELECT id FROM budgets WHERE company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()))));

CREATE POLICY "Users can update budget allocations"
  ON budget_allocations FOR UPDATE
  TO authenticated
  USING (budget_line_id IN (SELECT id FROM budget_lines WHERE budget_id IN (SELECT id FROM budgets WHERE company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()))));

CREATE POLICY "Users can delete budget allocations"
  ON budget_allocations FOR DELETE
  TO authenticated
  USING (budget_line_id IN (SELECT id FROM budget_lines WHERE budget_id IN (SELECT id FROM budgets WHERE company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()))));

-- Policies pour budget_expenses
CREATE POLICY "Users can view their company budget expenses"
  ON budget_expenses FOR SELECT
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can create budget expenses"
  ON budget_expenses FOR INSERT
  TO authenticated
  WITH CHECK (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can update their company budget expenses"
  ON budget_expenses FOR UPDATE
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can delete their company budget expenses"
  ON budget_expenses FOR DELETE
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Policies pour budget_forecasts
CREATE POLICY "Users can view budget forecasts"
  ON budget_forecasts FOR SELECT
  TO authenticated
  USING (budget_id IN (SELECT id FROM budgets WHERE company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())));

CREATE POLICY "Users can create budget forecasts"
  ON budget_forecasts FOR INSERT
  TO authenticated
  WITH CHECK (budget_id IN (SELECT id FROM budgets WHERE company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())));

CREATE POLICY "Users can update budget forecasts"
  ON budget_forecasts FOR UPDATE
  TO authenticated
  USING (budget_id IN (SELECT id FROM budgets WHERE company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())));

CREATE POLICY "Users can delete budget forecasts"
  ON budget_forecasts FOR DELETE
  TO authenticated
  USING (budget_id IN (SELECT id FROM budgets WHERE company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())));

-- Policies pour budget_alerts
CREATE POLICY "Users can view their company budget alerts"
  ON budget_alerts FOR SELECT
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can create budget alerts"
  ON budget_alerts FOR INSERT
  TO authenticated
  WITH CHECK (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can update their company budget alerts"
  ON budget_alerts FOR UPDATE
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can delete their company budget alerts"
  ON budget_alerts FOR DELETE
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Policies pour budget_revisions
CREATE POLICY "Users can view budget revisions"
  ON budget_revisions FOR SELECT
  TO authenticated
  USING (budget_id IN (SELECT id FROM budgets WHERE company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())));

CREATE POLICY "Users can create budget revisions"
  ON budget_revisions FOR INSERT
  TO authenticated
  WITH CHECK (budget_id IN (SELECT id FROM budgets WHERE company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())));

-- Fonction pour mettre à jour les montants dépensés
CREATE OR REPLACE FUNCTION update_budget_spent_amounts()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    IF NEW.budget_line_id IS NOT NULL THEN
      UPDATE budget_lines
      SET spent_amount = (
        SELECT COALESCE(SUM(amount), 0)
        FROM budget_expenses
        WHERE budget_line_id = NEW.budget_line_id
        AND expense_type = 'actual'
      ),
      updated_at = now()
      WHERE id = NEW.budget_line_id;
    END IF;

    IF NEW.allocation_id IS NOT NULL THEN
      UPDATE budget_allocations
      SET spent_amount = (
        SELECT COALESCE(SUM(amount), 0)
        FROM budget_expenses
        WHERE allocation_id = NEW.allocation_id
        AND expense_type = 'actual'
      ),
      updated_at = now()
      WHERE id = NEW.allocation_id;
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.budget_line_id IS NOT NULL THEN
      UPDATE budget_lines
      SET spent_amount = (
        SELECT COALESCE(SUM(amount), 0)
        FROM budget_expenses
        WHERE budget_line_id = OLD.budget_line_id
        AND expense_type = 'actual'
      ),
      updated_at = now()
      WHERE id = OLD.budget_line_id;
    END IF;

    IF OLD.allocation_id IS NOT NULL THEN
      UPDATE budget_allocations
      SET spent_amount = (
        SELECT COALESCE(SUM(amount), 0)
        FROM budget_expenses
        WHERE allocation_id = OLD.allocation_id
        AND expense_type = 'actual'
      ),
      updated_at = now()
      WHERE id = OLD.allocation_id;
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_update_budget_spent
  AFTER INSERT OR UPDATE OR DELETE ON budget_expenses
  FOR EACH ROW
  EXECUTE FUNCTION update_budget_spent_amounts();

-- Fonction pour créer des alertes automatiques
CREATE OR REPLACE FUNCTION check_budget_thresholds()
RETURNS TRIGGER AS $$
DECLARE
  v_current_percent numeric;
  v_company_id uuid;
BEGIN
  SELECT b.company_id INTO v_company_id
  FROM budgets b
  WHERE b.id = (SELECT budget_id FROM budget_lines WHERE id = NEW.id);

  IF NEW.allocated_amount > 0 THEN
    v_current_percent := (NEW.spent_amount / NEW.allocated_amount) * 100;

    IF v_current_percent >= 80 AND v_current_percent < 100 THEN
      INSERT INTO budget_alerts (company_id, budget_line_id, alert_type, severity, threshold_percent, current_percent, message)
      VALUES (
        v_company_id,
        NEW.id,
        'threshold',
        'warning',
        80,
        v_current_percent,
        format('Budget "%s" atteint %s%% de consommation', NEW.name, ROUND(v_current_percent, 2))
      )
      ON CONFLICT DO NOTHING;
    END IF;

    IF v_current_percent >= 100 THEN
      INSERT INTO budget_alerts (company_id, budget_line_id, alert_type, severity, threshold_percent, current_percent, message)
      VALUES (
        v_company_id,
        NEW.id,
        'overspend',
        'critical',
        100,
        v_current_percent,
        format('Budget "%s" dépassé : %s%%', NEW.name, ROUND(v_current_percent, 2))
      )
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_check_budget_thresholds
  AFTER UPDATE OF spent_amount ON budget_lines
  FOR EACH ROW
  WHEN (NEW.spent_amount IS DISTINCT FROM OLD.spent_amount)
  EXECUTE FUNCTION check_budget_thresholds();