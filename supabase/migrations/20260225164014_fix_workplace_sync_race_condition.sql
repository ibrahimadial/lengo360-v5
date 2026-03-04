/*
  # Fix Workplace Sync Race Condition

  1. Problem
    - When creating a user account for an employee, the sync_profile_to_employee trigger
      updates employees.user_id which triggers sync_employee_to_workplace_department
    - This tries to insert into workplace_department_members before the profile is committed
    - Causes foreign key violation: user_id not present in profiles table

  2. Solution
    - Check that the profile exists in the profiles table before inserting
    - This prevents race conditions during user account creation

  3. Changes
    - Modify sync_employee_to_workplace_department() to verify profile exists
    - Add EXISTS check before INSERT operations
*/

CREATE OR REPLACE FUNCTION sync_employee_to_workplace_department()
RETURNS TRIGGER AS $$
BEGIN
  -- Exclure les vendeurs, caissiers et gérants de boutique (ils n'ont accès qu'au PDV)
  IF LOWER(NEW.position) IN ('vendeur', 'caissier', 'vendeur/caissier', 'gérant de boutique') THEN
    -- Ne pas ajouter au workspace, supprimer si existant
    IF NEW.user_id IS NOT NULL THEN
      DELETE FROM workplace_department_members
      WHERE user_id = NEW.user_id;
    END IF;
    RETURN NEW;
  END IF;

  -- Vérifier que le profil existe avant d'insérer (évite les race conditions)
  IF NEW.department_id IS NOT NULL AND NEW.user_id IS NOT NULL THEN
    -- Ne faire l'insertion que si le profil existe
    IF EXISTS (SELECT 1 FROM profiles WHERE id = NEW.user_id) THEN
      INSERT INTO workplace_department_members (user_id, department_id)
      VALUES (NEW.user_id, NEW.department_id)
      ON CONFLICT (user_id, department_id) DO NOTHING;
    END IF;
  END IF;

  -- Si le département change, mettre à jour
  IF TG_OP = 'UPDATE' AND OLD.department_id IS DISTINCT FROM NEW.department_id THEN
    -- Supprimer l'ancienne association si elle existe
    IF OLD.department_id IS NOT NULL THEN
      DELETE FROM workplace_department_members
      WHERE user_id = NEW.user_id AND department_id = OLD.department_id;
    END IF;

    -- Ajouter la nouvelle association (avec vérification du profil)
    IF NEW.department_id IS NOT NULL AND NEW.user_id IS NOT NULL THEN
      IF EXISTS (SELECT 1 FROM profiles WHERE id = NEW.user_id) THEN
        INSERT INTO workplace_department_members (user_id, department_id)
        VALUES (NEW.user_id, NEW.department_id)
        ON CONFLICT (user_id, department_id) DO NOTHING;
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;