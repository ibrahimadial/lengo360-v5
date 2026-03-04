/*
  # Add Contract End Date to Employees

  1. Changes
    - Add `contract_end_date` column to `employees` table
    - This field is used for temporary contracts (Stage, CDD, Temps partiel)
    - Optional field, NULL for CDI (permanent contracts)

  2. Security
    - No RLS changes needed, inherits from table policies
*/

-- Add contract_end_date column to employees table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'employees'
    AND column_name = 'contract_end_date'
  ) THEN
    ALTER TABLE employees ADD COLUMN contract_end_date date;
  END IF;
END $$;

-- Add comment for documentation
COMMENT ON COLUMN employees.contract_end_date IS 'Date de fin de contrat pour les contrats temporaires (Stage, CDD, Temps partiel). NULL pour les CDI.';
