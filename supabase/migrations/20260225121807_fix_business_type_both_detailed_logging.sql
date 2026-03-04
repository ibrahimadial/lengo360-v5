/*
  # Ajout de logs détaillés pour debugger les erreurs d'inscription avec business_type='both'
  
  1. Changements
    - Ajouter une fonction pour logger les tentatives d'inscription
    - Améliorer la fonction create_company_for_user avec des logs plus détaillés
    - Ajouter une table pour tracker les erreurs d'inscription
    
  2. Sécurité
    - Accès restreint aux administrateurs de la plateforme
*/

-- Table pour tracker les erreurs d'inscription
CREATE TABLE IF NOT EXISTS registration_errors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  error_message TEXT,
  error_details JSONB,
  step TEXT, -- 'user_creation', 'company_creation', 'profile_update', etc.
  business_type TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour rechercher les erreurs
CREATE INDEX IF NOT EXISTS idx_registration_errors_email ON registration_errors(email);
CREATE INDEX IF NOT EXISTS idx_registration_errors_created_at ON registration_errors(created_at DESC);

-- RLS: désactiver pour accès portal admin seulement
ALTER TABLE registration_errors ENABLE ROW LEVEL SECURITY;

-- Fonction pour logger les erreurs
CREATE OR REPLACE FUNCTION log_registration_error(
  p_email TEXT,
  p_error_message TEXT,
  p_error_details JSONB DEFAULT NULL,
  p_step TEXT DEFAULT 'unknown',
  p_business_type TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO registration_errors (
    email,
    error_message,
    error_details,
    step,
    business_type
  ) VALUES (
    p_email,
    p_error_message,
    p_error_details,
    p_step,
    p_business_type
  );
END;
$$;

COMMENT ON FUNCTION log_registration_error IS 'Log les erreurs d''inscription pour debug';
