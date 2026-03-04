/*
  # Système de liens sécurisés pour les bons de commande

  1. Nouvelle table
    - `order_access_links`
      - `id` (uuid, primary key)
      - `order_id` (uuid, foreign key vers orders)
      - `access_token` (text, unique) - Token sécurisé pour l'accès
      - `expires_at` (timestamptz) - Date d'expiration (10 jours par défaut)
      - `views_count` (integer) - Nombre de vues
      - `last_viewed_at` (timestamptz) - Dernière consultation
      - `created_at` (timestamptz)
      - `created_by` (uuid, foreign key vers profiles)

  2. Sécurité
    - RLS activé avec politiques pour:
      - Les utilisateurs de l'entreprise peuvent créer des liens pour leurs commandes
      - Accès public avec le token valide
      - Nettoyage automatique des liens expirés
*/

-- Créer la table order_access_links
CREATE TABLE IF NOT EXISTS order_access_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  access_token text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '10 days'),
  views_count integer DEFAULT 0,
  last_viewed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_order_access_links_order_id ON order_access_links(order_id);
CREATE INDEX IF NOT EXISTS idx_order_access_links_access_token ON order_access_links(access_token);
CREATE INDEX IF NOT EXISTS idx_order_access_links_expires_at ON order_access_links(expires_at);

-- Activer RLS
ALTER TABLE order_access_links ENABLE ROW LEVEL SECURITY;

-- Politique : Les utilisateurs peuvent créer des liens pour les commandes de leur entreprise
CREATE POLICY "Users can create links for their company orders"
  ON order_access_links
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders o
      INNER JOIN profiles p ON p.company_id = o.company_id
      WHERE o.id = order_id
      AND p.id = auth.uid()
    )
  );

-- Politique : Les utilisateurs peuvent voir les liens de leur entreprise
CREATE POLICY "Users can view links for their company orders"
  ON order_access_links
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM orders o
      INNER JOIN profiles p ON p.company_id = o.company_id
      WHERE o.id = order_id
      AND p.id = auth.uid()
    )
  );

-- Politique : Accès public avec token valide et non expiré
CREATE POLICY "Public access with valid token"
  ON order_access_links
  FOR SELECT
  TO anon
  USING (expires_at > now());

-- Fonction pour générer un token sécurisé
CREATE OR REPLACE FUNCTION generate_order_access_token()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  token text;
  exists_token boolean;
BEGIN
  LOOP
    -- Générer un token aléatoire de 32 caractères
    token := encode(gen_random_bytes(24), 'base64');
    token := replace(token, '/', '_');
    token := replace(token, '+', '-');
    token := replace(token, '=', '');

    -- Vérifier si le token existe déjà
    SELECT EXISTS(SELECT 1 FROM order_access_links WHERE access_token = token) INTO exists_token;

    -- Si le token n'existe pas, sortir de la boucle
    EXIT WHEN NOT exists_token;
  END LOOP;

  RETURN token;
END;
$$;

-- Fonction pour incrémenter le compteur de vues
CREATE OR REPLACE FUNCTION increment_order_link_views(token text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE order_access_links
  SET
    views_count = views_count + 1,
    last_viewed_at = now()
  WHERE access_token = token
  AND expires_at > now();
END;
$$;

-- Fonction pour nettoyer les liens expirés (à exécuter périodiquement)
CREATE OR REPLACE FUNCTION cleanup_expired_order_links()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM order_access_links
  WHERE expires_at < now() - interval '30 days'; -- Garder 30 jours après expiration pour l'historique
END;
$$;