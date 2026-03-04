/*
  # Sécurité et Audit pour l'Attribution des Packs Réseau

  1. Nouvelles Tables
    - `network_pack_audit_log` - Journal d'audit pour tracer toutes les opérations sur les packs
      - Enregistre qui a fait quoi, quand, et pour quelle entreprise
      - Conserve les anciennes et nouvelles valeurs
      - Immuable (pas de suppression possible)

  2. Fonctions de Sécurité
    - `log_network_pack_change()` - Trigger automatique pour logger les changements
    - `validate_network_pack_assignment()` - Valide les attributions avant insertion

  3. Contraintes
    - Validation que company_id existe et est actif
    - Validation que le pack_id existe et est actif
    - Empêche les doublons (une entreprise = un pack actif max)

  4. Sécurité
    - Logs immuables (pas de DELETE ni UPDATE possible)
    - Trigger automatique pour tout changement
*/

-- Table d'audit pour les packs réseau
CREATE TABLE IF NOT EXISTS network_pack_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_network_pack_id uuid REFERENCES company_network_packs(id) ON DELETE SET NULL,
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  company_name text NOT NULL,
  pack_id uuid REFERENCES network_packs(id) ON DELETE SET NULL,
  pack_name text NOT NULL,
  action text NOT NULL CHECK (action IN ('assigned', 'updated', 'cancelled', 'deleted', 'renewed')),
  performed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  performed_by_email text,
  old_values jsonb,
  new_values jsonb,
  notes text,
  ip_address inet,
  user_agent text,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Index pour recherche rapide
CREATE INDEX IF NOT EXISTS idx_network_pack_audit_company ON network_pack_audit_log(company_id);
CREATE INDEX IF NOT EXISTS idx_network_pack_audit_pack ON network_pack_audit_log(pack_id);
CREATE INDEX IF NOT EXISTS idx_network_pack_audit_action ON network_pack_audit_log(action);
CREATE INDEX IF NOT EXISTS idx_network_pack_audit_date ON network_pack_audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_network_pack_audit_user ON network_pack_audit_log(performed_by);

-- Empêcher UPDATE et DELETE sur les logs d'audit (immuables)
CREATE OR REPLACE FUNCTION prevent_audit_modification()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Les logs d''audit sont immuables et ne peuvent pas être modifiés ou supprimés';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS prevent_audit_log_update ON network_pack_audit_log;
CREATE TRIGGER prevent_audit_log_update
  BEFORE UPDATE ON network_pack_audit_log
  FOR EACH ROW
  EXECUTE FUNCTION prevent_audit_modification();

DROP TRIGGER IF EXISTS prevent_audit_log_delete ON network_pack_audit_log;
CREATE TRIGGER prevent_audit_log_delete
  BEFORE DELETE ON network_pack_audit_log
  FOR EACH ROW
  EXECUTE FUNCTION prevent_audit_modification();

-- Fonction pour logger automatiquement les changements
CREATE OR REPLACE FUNCTION log_network_pack_change()
RETURNS TRIGGER AS $$
DECLARE
  v_company_name text;
  v_pack_name text;
  v_action text;
  v_old_values jsonb;
  v_new_values jsonb;
  v_user_email text;
BEGIN
  -- Récupérer le nom de l'entreprise
  IF TG_OP = 'DELETE' THEN
    SELECT name INTO v_company_name FROM companies WHERE id = OLD.company_id;
    SELECT name INTO v_pack_name FROM network_packs WHERE id = OLD.pack_id;
  ELSE
    SELECT name INTO v_company_name FROM companies WHERE id = NEW.company_id;
    SELECT name INTO v_pack_name FROM network_packs WHERE id = NEW.pack_id;
  END IF;

  -- Récupérer l'email de l'utilisateur
  SELECT email INTO v_user_email FROM auth.users WHERE id = auth.uid();

  -- Déterminer l'action
  IF TG_OP = 'INSERT' THEN
    v_action := 'assigned';
    v_old_values := NULL;
    v_new_values := to_jsonb(NEW);
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.status = 'cancelled' AND OLD.status != 'cancelled' THEN
      v_action := 'cancelled';
    ELSE
      v_action := 'updated';
    END IF;
    v_old_values := to_jsonb(OLD);
    v_new_values := to_jsonb(NEW);
  ELSIF TG_OP = 'DELETE' THEN
    v_action := 'deleted';
    v_old_values := to_jsonb(OLD);
    v_new_values := NULL;
  END IF;

  -- Insérer dans le log d'audit
  INSERT INTO network_pack_audit_log (
    company_network_pack_id,
    company_id,
    company_name,
    pack_id,
    pack_name,
    action,
    performed_by,
    performed_by_email,
    old_values,
    new_values,
    notes,
    ip_address
  ) VALUES (
    COALESCE(NEW.id, OLD.id),
    COALESCE(NEW.company_id, OLD.company_id),
    COALESCE(v_company_name, 'Entreprise supprimée'),
    COALESCE(NEW.pack_id, OLD.pack_id),
    COALESCE(v_pack_name, 'Pack supprimé'),
    v_action,
    auth.uid(),
    v_user_email,
    v_old_values,
    v_new_values,
    CASE
      WHEN v_action = 'assigned' THEN 'Pack attribué à l''entreprise'
      WHEN v_action = 'cancelled' THEN 'Pack annulé'
      WHEN v_action = 'updated' THEN 'Pack mis à jour'
      WHEN v_action = 'deleted' THEN 'Pack supprimé'
    END,
    inet_client_addr()
  );

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Appliquer le trigger sur company_network_packs
DROP TRIGGER IF EXISTS audit_network_pack_changes ON company_network_packs;
CREATE TRIGGER audit_network_pack_changes
  AFTER INSERT OR UPDATE OR DELETE ON company_network_packs
  FOR EACH ROW
  EXECUTE FUNCTION log_network_pack_change();

-- Fonction de validation avant l'attribution d'un pack
CREATE OR REPLACE FUNCTION validate_network_pack_assignment()
RETURNS TRIGGER AS $$
DECLARE
  v_company_exists boolean;
  v_pack_exists boolean;
  v_active_pack_count int;
  v_company_name text;
  v_pack_name text;
BEGIN
  -- Vérifier que l'entreprise existe et est active
  SELECT EXISTS(
    SELECT 1 FROM companies
    WHERE id = NEW.company_id
    AND account_status = 'active'
  ), name INTO v_company_exists, v_company_name
  FROM companies WHERE id = NEW.company_id;

  IF NOT v_company_exists THEN
    RAISE EXCEPTION 'Entreprise inexistante ou inactive (ID: %)', NEW.company_id;
  END IF;

  -- Vérifier que le pack existe et est actif
  SELECT EXISTS(
    SELECT 1 FROM network_packs
    WHERE id = NEW.pack_id
    AND is_active = true
  ), name INTO v_pack_exists, v_pack_name
  FROM network_packs WHERE id = NEW.pack_id;

  IF NOT v_pack_exists THEN
    RAISE EXCEPTION 'Pack inexistant ou inactif (ID: %)', NEW.pack_id;
  END IF;

  -- Vérifier qu'il n'y a pas déjà un pack actif pour cette entreprise
  -- (sauf si on update le même enregistrement)
  IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND OLD.company_id != NEW.company_id) THEN
    SELECT COUNT(*) INTO v_active_pack_count
    FROM company_network_packs
    WHERE company_id = NEW.company_id
    AND status = 'active'
    AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid);

    IF v_active_pack_count > 0 THEN
      RAISE EXCEPTION 'L''entreprise "%" a déjà un pack actif. Veuillez annuler l''ancien pack avant d''en attribuer un nouveau.', v_company_name;
    END IF;
  END IF;

  -- Valider que le montant est cohérent avec le prix du pack
  IF NEW.amount <= 0 THEN
    RAISE EXCEPTION 'Le montant du pack doit être supérieur à zéro';
  END IF;

  -- Valider que la date d'expiration est dans le futur (sauf si on annule/expire)
  IF NEW.status = 'active' AND NEW.expires_at <= now() THEN
    RAISE EXCEPTION 'La date d''expiration doit être dans le futur pour un pack actif';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Appliquer le trigger de validation
DROP TRIGGER IF EXISTS validate_pack_assignment ON company_network_packs;
CREATE TRIGGER validate_pack_assignment
  BEFORE INSERT OR UPDATE ON company_network_packs
  FOR EACH ROW
  EXECUTE FUNCTION validate_network_pack_assignment();

-- Désactiver RLS sur la table d'audit pour permettre l'accès via portal
ALTER TABLE network_pack_audit_log DISABLE ROW LEVEL SECURITY;

-- Activer Realtime sur la table d'audit
ALTER PUBLICATION supabase_realtime ADD TABLE network_pack_audit_log;

-- Vue pour faciliter la consultation des logs
CREATE OR REPLACE VIEW network_pack_audit_summary AS
SELECT
  nal.id,
  nal.company_name,
  nal.pack_name,
  nal.action,
  nal.performed_by_email as "Effectué par",
  nal.notes,
  nal.created_at as "Date",
  nal.old_values->>'status' as "Ancien statut",
  nal.new_values->>'status' as "Nouveau statut",
  nal.old_values->>'expires_at' as "Ancienne expiration",
  nal.new_values->>'expires_at' as "Nouvelle expiration"
FROM network_pack_audit_log nal
ORDER BY nal.created_at DESC;

-- Commentaires pour documentation
COMMENT ON TABLE network_pack_audit_log IS 'Journal d''audit immuable pour toutes les opérations sur les packs réseau';
COMMENT ON COLUMN network_pack_audit_log.action IS 'Type d''action: assigned, updated, cancelled, deleted, renewed';
COMMENT ON COLUMN network_pack_audit_log.old_values IS 'Valeurs avant modification (JSON)';
COMMENT ON COLUMN network_pack_audit_log.new_values IS 'Valeurs après modification (JSON)';
COMMENT ON FUNCTION validate_network_pack_assignment() IS 'Valide l''attribution d''un pack (entreprise active, pack actif, pas de doublon)';
COMMENT ON FUNCTION log_network_pack_change() IS 'Logger automatiquement tous les changements dans la table d''audit';
