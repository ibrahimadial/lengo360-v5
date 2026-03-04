/*
  # Ajouter les champs de paie à la table employees

  1. Nouvelles colonnes
    - `cnss_number` - Numéro CNSS spécifique de l'employé
    - `payment_method` - Méthode de paiement (bank_transfer, cash, check, mobile_money)
    - `bank_name` - Nom de la banque de l'employé
    - `bank_account_number` - Numéro de compte bancaire / IBAN / RIB
    - `base_hours` - Heures de base par mois (défaut 173.33)
    - `leave_entitlement` - Jours de congé annuels accordés

  2. Sécurité
    - Les colonnes utilisent les politiques RLS existantes de la table employees
    - Index créés pour optimiser les recherches
*/

-- Ajouter la colonne cnss_number
ALTER TABLE employees
ADD COLUMN IF NOT EXISTS cnss_number TEXT;

-- Ajouter la colonne payment_method avec contrainte
ALTER TABLE employees
ADD COLUMN IF NOT EXISTS payment_method TEXT
CHECK (payment_method IN ('bank_transfer', 'cash', 'check', 'mobile_money'))
DEFAULT 'bank_transfer';

-- Ajouter la colonne bank_name
ALTER TABLE employees
ADD COLUMN IF NOT EXISTS bank_name TEXT;

-- Ajouter la colonne bank_account_number
ALTER TABLE employees
ADD COLUMN IF NOT EXISTS bank_account_number TEXT;

-- Ajouter la colonne base_hours avec valeur par défaut
ALTER TABLE employees
ADD COLUMN IF NOT EXISTS base_hours NUMERIC(10,2) DEFAULT 173.33;

-- Ajouter la colonne leave_entitlement avec valeur par défaut de 2.5 jours/mois (30 jours/an)
ALTER TABLE employees
ADD COLUMN IF NOT EXISTS leave_entitlement NUMERIC(10,2) DEFAULT 30;

-- Créer un index sur cnss_number pour les recherches rapides
CREATE INDEX IF NOT EXISTS idx_employees_cnss_number
ON employees(cnss_number)
WHERE cnss_number IS NOT NULL;

-- Créer un index sur bank_account_number
CREATE INDEX IF NOT EXISTS idx_employees_bank_account
ON employees(bank_account_number)
WHERE bank_account_number IS NOT NULL;

-- Commentaires pour la documentation
COMMENT ON COLUMN employees.cnss_number IS 'Numéro CNSS de l''employé pour les cotisations sociales';
COMMENT ON COLUMN employees.payment_method IS 'Méthode de paiement du salaire (virement, espèces, chèque, mobile money)';
COMMENT ON COLUMN employees.bank_name IS 'Nom de la banque où l''employé reçoit son salaire';
COMMENT ON COLUMN employees.bank_account_number IS 'Numéro de compte bancaire / IBAN / RIB de l''employé';
COMMENT ON COLUMN employees.base_hours IS 'Heures de base mensuelles pour le calcul de la paie (défaut: 173.33h)';
COMMENT ON COLUMN employees.leave_entitlement IS 'Nombre de jours de congé annuels accordés';
