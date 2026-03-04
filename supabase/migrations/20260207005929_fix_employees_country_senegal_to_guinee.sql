/*
  # Correction du pays des employés : Senegal → Guinée

  1. Modification
    - Met à jour tous les employés ayant "Senegal" comme pays vers "Guinée"
    - Cette correction s'applique aux données existantes qui avaient la mauvaise valeur par défaut

  2. Notes
    - Aucune modification de structure de table
    - Simple mise à jour des données existantes
    - Cette migration est idempotente (peut être exécutée plusieurs fois sans risque)
*/

-- Mettre à jour le pays de "Senegal" à "Guinée" pour tous les employés
UPDATE employees
SET country = 'Guinée'
WHERE country = 'Senegal';
