/*
  # Ajout des cotisations employeur VF et ONFPP

  1. Modifications
    - Ajout de la colonne `versement_forfaitaire` pour le versement forfaitaire de 6% (côté employeur)
    - Ajout de la colonne `onfpp` pour l'ONFPP de 1,5% (côté employeur)
    - Mise à jour de la colonne `total_employer_cost` pour inclure ces nouvelles cotisations
    
  2. Notes
    - Versement Forfaitaire : 6% du salaire brut (charge patronale)
    - ONFPP (Office National de Formation et de Perfectionnement Professionnels) : 1,5% du salaire brut (charge patronale)
    - Ces cotisations s'ajoutent à la CNSS employeur (18%)
*/

-- Ajouter la colonne versement_forfaitaire (6% du salaire brut)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payroll_slips' AND column_name = 'versement_forfaitaire'
  ) THEN
    ALTER TABLE payroll_slips ADD COLUMN versement_forfaitaire numeric DEFAULT 0;
  END IF;
END $$;

-- Ajouter la colonne onfpp (1,5% du salaire brut)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'payroll_slips' AND column_name = 'onfpp'
  ) THEN
    ALTER TABLE payroll_slips ADD COLUMN onfpp numeric DEFAULT 0;
  END IF;
END $$;

-- Mettre à jour les bulletins existants pour calculer ces nouvelles cotisations
UPDATE payroll_slips
SET 
  versement_forfaitaire = ROUND(gross_salary * 0.06, 0),
  onfpp = ROUND(gross_salary * 0.015, 0),
  total_employer_cost = ROUND(gross_salary + cnss_employer + (gross_salary * 0.06) + (gross_salary * 0.015), 0)
WHERE versement_forfaitaire = 0 OR versement_forfaitaire IS NULL;
