/*
  # Ajout des modules manquants et configuration du rôle Vendeur

  1. Nouveaux modules
    - POS (Point de vente)
    - Note Pro (Notes & Actions)
    - Support

  2. Permissions pour le rôle Vendeur
    - Accès complet au POS
    - Accès à Note Pro
    - Accès en lecture aux RH (pour voir son dossier)
    - Accès au Support pour créer des tickets
*/

-- Ajouter les modules manquants s'ils n'existent pas
INSERT INTO modules (name, display_name, description, icon)
VALUES 
  ('pos', 'Point de Vente (POS)', 'Système de caisse et vente en temps réel', 'ShoppingCart')
ON CONFLICT (name) DO NOTHING;

INSERT INTO modules (name, display_name, description, icon)
VALUES 
  ('note_pro', 'Note Pro', 'Notes professionnelles et mémos', 'FileText')
ON CONFLICT (name) DO NOTHING;

INSERT INTO modules (name, display_name, description, icon)
VALUES 
  ('support', 'Support', 'Support et assistance technique', 'Headphones')
ON CONFLICT (name) DO NOTHING;

-- Supprimer toutes les permissions existantes pour les rôles "Vendeur" et "Caissier"
DELETE FROM role_permissions
WHERE role_id IN (
  SELECT id FROM roles 
  WHERE name IN ('Vendeur', 'Caissier')
);

-- Configurer les permissions pour le rôle Vendeur
-- 1. Point de Vente (POS) - Accès complet
INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
SELECT 
  r.id,
  m.id,
  true,
  true,
  true,
  false
FROM roles r
CROSS JOIN modules m
WHERE r.name = 'Vendeur'
  AND m.name = 'pos';

-- 2. Note Pro - Accès complet pour ses propres notes
INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
SELECT 
  r.id,
  m.id,
  true,
  true,
  true,
  true
FROM roles r
CROSS JOIN modules m
WHERE r.name = 'Vendeur'
  AND m.name = 'promotion'; -- Note Pro fait partie du module promotion

-- 3. Ressources Humaines - Lecture seulement (pour consulter son dossier)
INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
SELECT 
  r.id,
  m.id,
  true,
  false,
  false,
  false
FROM roles r
CROSS JOIN modules m
WHERE r.name = 'Vendeur'
  AND m.name = 'hr';

-- 4. Support - Lecture et création de tickets
INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
SELECT 
  r.id,
  m.id,
  true,
  true,
  false,
  false
FROM roles r
CROSS JOIN modules m
WHERE r.name = 'Vendeur'
  AND m.name = 'support';

-- Configurer aussi pour le rôle Caissier (même permissions que Vendeur)
-- 1. Point de Vente (POS)
INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
SELECT 
  r.id,
  m.id,
  true,
  true,
  true,
  false
FROM roles r
CROSS JOIN modules m
WHERE r.name = 'Caissier'
  AND m.name = 'pos';

-- 2. Note Pro
INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
SELECT 
  r.id,
  m.id,
  true,
  true,
  true,
  true
FROM roles r
CROSS JOIN modules m
WHERE r.name = 'Caissier'
  AND m.name = 'promotion';

-- 3. RH - Lecture seulement
INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
SELECT 
  r.id,
  m.id,
  true,
  false,
  false,
  false
FROM roles r
CROSS JOIN modules m
WHERE r.name = 'Caissier'
  AND m.name = 'hr';

-- 4. Support
INSERT INTO role_permissions (role_id, module_id, can_view, can_create, can_edit, can_delete)
SELECT 
  r.id,
  m.id,
  true,
  true,
  false,
  false
FROM roles r
CROSS JOIN modules m
WHERE r.name = 'Caissier'
  AND m.name = 'support';
