/*
  # Synchronisation des employés avec leurs départements dans Workplace

  1. Corrections
    - Synchronise tous les employés qui ont un department_id et user_id dans la table workplace_department_members
    - Crée un trigger pour synchroniser automatiquement les nouveaux employés et les changements de département
    - Garantit que tous les employés peuvent voir leur département dans l'espace Workplace

  2. Sécurité
    - Évite les doublons avec ON CONFLICT
    - Mise à jour automatique lors des changements de département
*/

-- Synchroniser tous les employés existants avec leurs départements
INSERT INTO workplace_department_members (user_id, department_id)
SELECT DISTINCT e.user_id, e.department_id
FROM employees e
WHERE e.department_id IS NOT NULL 
  AND e.user_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 
    FROM workplace_department_members wdm 
    WHERE wdm.user_id = e.user_id 
      AND wdm.department_id = e.department_id
  )
ON CONFLICT (user_id, department_id) DO NOTHING;

-- Créer une fonction pour synchroniser automatiquement
CREATE OR REPLACE FUNCTION sync_employee_to_workplace_department()
RETURNS TRIGGER AS $$
BEGIN
  -- Si l'employé a un department_id et un user_id, l'ajouter dans workplace_department_members
  IF NEW.department_id IS NOT NULL AND NEW.user_id IS NOT NULL THEN
    INSERT INTO workplace_department_members (user_id, department_id)
    VALUES (NEW.user_id, NEW.department_id)
    ON CONFLICT (user_id, department_id) DO NOTHING;
  END IF;

  -- Si le département change, mettre à jour
  IF TG_OP = 'UPDATE' AND OLD.department_id IS DISTINCT FROM NEW.department_id THEN
    -- Supprimer l'ancienne association si elle existe
    IF OLD.department_id IS NOT NULL THEN
      DELETE FROM workplace_department_members 
      WHERE user_id = NEW.user_id AND department_id = OLD.department_id;
    END IF;
    
    -- Ajouter la nouvelle association
    IF NEW.department_id IS NOT NULL AND NEW.user_id IS NOT NULL THEN
      INSERT INTO workplace_department_members (user_id, department_id)
      VALUES (NEW.user_id, NEW.department_id)
      ON CONFLICT (user_id, department_id) DO NOTHING;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer le trigger sur la table employees
DROP TRIGGER IF EXISTS sync_employee_department_trigger ON employees;
CREATE TRIGGER sync_employee_department_trigger
  AFTER INSERT OR UPDATE OF department_id, user_id ON employees
  FOR EACH ROW
  EXECUTE FUNCTION sync_employee_to_workplace_department();
