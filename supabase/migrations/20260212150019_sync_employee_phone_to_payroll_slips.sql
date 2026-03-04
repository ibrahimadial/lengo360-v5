/*
  # Synchroniser les téléphones des employés vers les bulletins de paie

  1. Modifications
    - Mettre à jour les bulletins de paie existants avec les numéros de téléphone des employés
    - Ne mettre à jour que les bulletins sans téléphone

  2. Détails
    - Copie le téléphone depuis la table employees vers payroll_slips
    - Basé sur la foreign key employee_id
*/

-- Mettre à jour les bulletins de paie existants avec les téléphones des employés
UPDATE payroll_slips ps
SET employee_phone = e.phone
FROM employees e
WHERE ps.employee_id = e.id
  AND (ps.employee_phone IS NULL OR ps.employee_phone = '')
  AND e.phone IS NOT NULL
  AND e.phone != '';
