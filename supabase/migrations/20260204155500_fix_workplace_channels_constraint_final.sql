/*
  # Fix workplace_channels constraint - Solution définitive
  
  1. Problème identifié
    - La fonction `create_default_workplace_channels()` utilise des valeurs INVALIDES
    - Elle utilise: 'announcements' et 'general'
    - Mais la contrainte CHECK n'accepte que: 'public', 'private', 'direct'
    - Cela provoque l'erreur lors de la création d'une nouvelle company
  
  2. Solution définitive
    - Corriger la fonction `create_default_workplace_channels()`
    - Remplacer 'announcements' par 'public'
    - Remplacer 'general' par 'public'
    - S'assurer que TOUS les canaux créés utilisent des valeurs valides
*/

-- Recréer la fonction avec les valeurs correctes
CREATE OR REPLACE FUNCTION create_default_workplace_channels()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Canal Annonces (FIX: use 'public' instead of 'announcements')
  INSERT INTO workplace_channels (company_id, team_id, name, description, channel_type, created_by)
  VALUES (
    NEW.company_id,
    NEW.id,
    'annonces',
    'Annonces importantes de l''équipe',
    'public',  -- FIX: était 'announcements'
    NEW.created_by
  );

  -- Canal Général (FIX: use 'public' instead of 'general')
  INSERT INTO workplace_channels (company_id, team_id, name, description, channel_type, created_by)
  VALUES (
    NEW.company_id,
    NEW.id,
    'général',
    'Discussions générales de l''équipe',
    'public',  -- FIX: était 'general'
    NEW.created_by
  );

  -- Canal Random (FIX: use 'public' instead of 'general')
  INSERT INTO workplace_channels (company_id, team_id, name, description, channel_type, created_by)
  VALUES (
    NEW.company_id,
    NEW.id,
    'random',
    'Discussions informelles et détente',
    'public',  -- FIX: était 'general'
    NEW.created_by
  );

  -- Canal Aide & Support (FIX: use 'public' instead of 'general')
  INSERT INTO workplace_channels (company_id, team_id, name, description, channel_type, created_by)
  VALUES (
    NEW.company_id,
    NEW.id,
    'aide-support',
    'Questions et support technique',
    'public',  -- FIX: était 'general'
    NEW.created_by
  );

  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION create_default_workplace_channels IS 'Crée les canaux par défaut pour une nouvelle équipe workplace (version corrigée avec channel_type valides uniquement: public, private, direct)';
