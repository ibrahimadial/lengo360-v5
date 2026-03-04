/*
  # Amélioration du suivi des assignations de rôles et départements

  1. Optimisations
    - Ajout d'index sur profiles(role_id) et profiles(department_id)
    - Améliore les performances des jointures dans user_profiles_with_email
  
  2. Vérifications
    - Vérifie que les rôles et départements existent avant l'assignation
    - S'assure de la cohérence des données
*/

-- Créer un index sur role_id pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_profiles_role_id 
  ON profiles(role_id) 
  WHERE role_id IS NOT NULL;

-- Créer un index sur department_id pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_profiles_department_id 
  ON profiles(department_id) 
  WHERE department_id IS NOT NULL;

-- Créer un index composite pour les requêtes par company + role
CREATE INDEX IF NOT EXISTS idx_profiles_company_role 
  ON profiles(company_id, role_id) 
  WHERE role_id IS NOT NULL;

-- Créer un index composite pour les requêtes par company + department
CREATE INDEX IF NOT EXISTS idx_profiles_company_department 
  ON profiles(company_id, department_id) 
  WHERE department_id IS NOT NULL;

-- Fonction pour valider l'assignation d'un rôle
CREATE OR REPLACE FUNCTION validate_role_assignment()
RETURNS TRIGGER AS $$
BEGIN
  -- Si un role_id est assigné, vérifier qu'il existe et appartient à la même company
  IF NEW.role_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM roles 
      WHERE id = NEW.role_id 
      AND company_id = NEW.company_id
    ) THEN
      RAISE EXCEPTION 'Le rôle sélectionné n''existe pas ou n''appartient pas à cette entreprise';
    END IF;
  END IF;

  -- Si un department_id est assigné, vérifier qu'il existe et appartient à la même company
  IF NEW.department_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM departments 
      WHERE id = NEW.department_id 
      AND company_id = NEW.company_id
      AND active = true
    ) THEN
      RAISE EXCEPTION 'Le département sélectionné n''existe pas, n''appartient pas à cette entreprise ou n''est pas actif';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer le trigger de validation
DROP TRIGGER IF EXISTS validate_profile_role_department ON profiles;
CREATE TRIGGER validate_profile_role_department
  BEFORE INSERT OR UPDATE OF role_id, department_id ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION validate_role_assignment();
