/*
  # Ajout de l'ancienneté aux bulletins de paie

  1. Modifications
    - Ajout de la colonne `hire_date` (date d'entrée/embauche) pour référence
    - Ajout de la colonne `seniority_years` pour stocker les années d'ancienneté
    - Ajout de la colonne `seniority_months` pour stocker les mois d'ancienneté additionnels
    
  2. Notes
    - L'ancienneté est calculée à partir de la date d'embauche (hire_date) de l'employé
    - Elle est calculée à la date du bulletin de paie (période)
    - Format: X années et Y mois
*/

-- Ajouter la colonne hire_date pour référence
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payroll_slips' AND column_name = 'hire_date'
  ) THEN
    ALTER TABLE payroll_slips ADD COLUMN hire_date date;
  END IF;
END $$;

-- Ajouter la colonne seniority_years (nombre d'années complètes)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payroll_slips' AND column_name = 'seniority_years'
  ) THEN
    ALTER TABLE payroll_slips ADD COLUMN seniority_years integer DEFAULT 0;
  END IF;
END $$;

-- Ajouter la colonne seniority_months (mois additionnels après les années complètes)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payroll_slips' AND column_name = 'seniority_months'
  ) THEN
    ALTER TABLE payroll_slips ADD COLUMN seniority_months integer DEFAULT 0;
  END IF;
END $$;

-- Mettre à jour les bulletins existants avec les données d'ancienneté
UPDATE payroll_slips ps
SET 
  hire_date = e.hire_date,
  seniority_years = EXTRACT(YEAR FROM AGE(
    MAKE_DATE(ps.period_year, ps.period_month, 1),
    e.hire_date
  ))::integer,
  seniority_months = EXTRACT(MONTH FROM AGE(
    MAKE_DATE(ps.period_year, ps.period_month, 1),
    e.hire_date
  ))::integer
FROM employees e
WHERE ps.employee_id = e.id
  AND e.hire_date IS NOT NULL;
