/*
  # Ajouter accès public pour les devis en ligne

  1. Objectif
    - Permettre aux utilisateurs anonymes de visualiser les devis via un lien public
    - Donner accès en lecture aux données nécessaires pour afficher un devis

  2. Tables concernées
    - `quotes` : Accès SELECT anonyme pour les devis
    - `quote_items` : Accès SELECT anonyme pour les articles du devis
    - `companies` : Accès SELECT anonyme pour les informations de l'entreprise
    - `company_settings` : Accès SELECT anonyme pour les paramètres (logo, cachet, etc.)
    - `customers` : Accès SELECT anonyme pour les informations du client

  3. Storage
    - Permettre le téléchargement public des assets de l'entreprise (logos, cachets)

  4. Sécurité
    - Accès en lecture seule (SELECT uniquement)
    - Aucun accès en écriture pour les utilisateurs anonymes
    - Les modifications de devis restent réservées aux utilisateurs authentifiés
*/

-- Permettre aux utilisateurs anonymes de lire les devis
CREATE POLICY "Allow anonymous to view quotes"
  ON quotes
  FOR SELECT
  TO anon
  USING (true);

-- Permettre aux utilisateurs anonymes de lire les articles de devis
CREATE POLICY "Allow anonymous to view quote_items"
  ON quote_items
  FOR SELECT
  TO anon
  USING (true);

-- Permettre aux utilisateurs anonymes de lire les informations des entreprises
CREATE POLICY "Allow anonymous to view companies for quotes"
  ON companies
  FOR SELECT
  TO anon
  USING (true);

-- Permettre aux utilisateurs anonymes de lire les paramètres des entreprises
CREATE POLICY "Allow anonymous to view company_settings for quotes"
  ON company_settings
  FOR SELECT
  TO anon
  USING (true);

-- Permettre aux utilisateurs anonymes de lire les informations des clients
CREATE POLICY "Allow anonymous to view customers for quotes"
  ON customers
  FOR SELECT
  TO anon
  USING (true);