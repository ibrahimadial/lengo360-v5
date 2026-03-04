/*
  # Fix workplace channels - Invalid channel_type values

  1. Problem
    - Trigger `create_default_workplace_channels_for_department()` uses invalid values
    - Uses: 'announcements', 'general' which are NOT in CHECK constraint
    - CHECK constraint only allows: 'public', 'private', 'direct'
    - This causes registration to fail when departments are created

  2. Solution
    - Update trigger to use ONLY valid channel_type values
    - Replace 'announcements' with 'public'
    - Replace 'general' with 'public'
*/

-- Fix the trigger function to use valid channel_type values
CREATE OR REPLACE FUNCTION create_default_workplace_channels_for_department()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  company_team_id uuid;
  company_creator uuid;
BEGIN
  -- Récupérer l'équipe et le créateur de la company
  SELECT wt.id, wt.created_by INTO company_team_id, company_creator
  FROM workplace_teams wt
  WHERE wt.company_id = NEW.company_id
  LIMIT 1;

  -- Si pas d'équipe trouvée, utiliser les valeurs par défaut
  IF company_team_id IS NULL THEN
    company_creator := NEW.created_by;
  END IF;

  -- Canal Annonces (FIX: use 'public' instead of 'announcements')
  INSERT INTO workplace_channels (company_id, team_id, department_id, name, description, channel_type, created_by)
  VALUES (
    NEW.company_id,
    company_team_id,
    NEW.id,
    'annonces',
    'Annonces importantes du département',
    'public',  -- FIX: was 'announcements'
    company_creator
  )
  ON CONFLICT DO NOTHING;

  -- Canal Général (FIX: use 'public' instead of 'general')
  INSERT INTO workplace_channels (company_id, team_id, department_id, name, description, channel_type, created_by)
  VALUES (
    NEW.company_id,
    company_team_id,
    NEW.id,
    'général',
    'Discussions générales du département',
    'public',  -- FIX: was 'general'
    company_creator
  )
  ON CONFLICT DO NOTHING;

  -- Canal Random (FIX: use 'public' instead of 'general')
  INSERT INTO workplace_channels (company_id, team_id, department_id, name, description, channel_type, created_by)
  VALUES (
    NEW.company_id,
    company_team_id,
    NEW.id,
    'random',
    'Discussions informelles et détente',
    'public',  -- FIX: was 'general'
    company_creator
  )
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION create_default_workplace_channels_for_department IS 'Crée les canaux par défaut pour un nouveau département (version corrigée avec channel_type valides)';
