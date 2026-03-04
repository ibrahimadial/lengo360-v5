/*
  # Exclure les Vendeurs et Caissiers du Workspace

  1. Corrections
    - Supprime les vendeurs et caissiers de workplace_department_members
    - Met à jour le trigger pour ne pas synchroniser les vendeurs/caissiers
    - Les vendeurs/caissiers ne doivent avoir accès qu'au PDV/Caisse, pas au Workspace

  2. Sécurité
    - Applique la règle métier : Vendeur/Caissier = accès PDV uniquement
*/

-- Supprimer les vendeurs et caissiers de workplace_department_members
DELETE FROM workplace_department_members wdm
WHERE EXISTS (
  SELECT 1 
  FROM employees e 
  WHERE e.user_id = wdm.user_id 
    AND LOWER(e.position) IN ('vendeur', 'caissier', 'vendeur/caissier', 'gérant de boutique')
);

-- Recréer la fonction de synchronisation en excluant vendeurs/caissiers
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

-- Le trigger existe déjà, pas besoin de le recréer
