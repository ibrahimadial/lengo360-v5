/*
  # Fix fix_user_workplace_access function - Invalid channel_type values

  1. Problem
    - Function `fix_user_workplace_access()` uses invalid channel_type values
    - Uses: 'general', 'announcements' which violate CHECK constraint
    - Also uses wrong column name 'type' instead of 'channel_type'

  2. Solution
    - Update to use valid column name 'channel_type'
    - Use valid values: 'public' instead of 'general' and 'announcements'
*/

CREATE OR REPLACE FUNCTION fix_user_workplace_access()
RETURNS json AS $$
DECLARE
  v_user_id uuid;
  v_company_id uuid;
  v_team_id uuid;
  v_company_name text;
  v_issues_fixed integer := 0;
BEGIN
  -- Get current user ID
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'User not authenticated'
    );
  END IF;
  
  -- Get user's company
  SELECT company_id INTO v_company_id
  FROM profiles
  WHERE id = v_user_id;
  
  -- If user has no company, cannot fix workplace access
  IF v_company_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'User has no company assigned'
    );
  END IF;
  
  -- Get company name
  SELECT name INTO v_company_name
  FROM companies
  WHERE id = v_company_id;
  
  -- Check if user has a workplace team
  SELECT wt.id INTO v_team_id
  FROM workplace_teams wt
  INNER JOIN workplace_team_members wtm ON wtm.team_id = wt.id
  WHERE wt.company_id = v_company_id
    AND wtm.user_id = v_user_id
  LIMIT 1;
  
  -- If no team found, create one
  IF v_team_id IS NULL THEN
    -- Check if a general team exists for this company
    SELECT id INTO v_team_id
    FROM workplace_teams
    WHERE company_id = v_company_id
      AND name = 'Équipe Générale'
    LIMIT 1;
    
    -- If no general team exists, create it
    IF v_team_id IS NULL THEN
      INSERT INTO workplace_teams (company_id, name, description, created_by)
      VALUES (v_company_id, 'Équipe Générale', 'Équipe principale', v_user_id)
      RETURNING id INTO v_team_id;
    END IF;
    
    -- Add user to team
    INSERT INTO workplace_team_members (team_id, user_id, role)
    VALUES (
      v_team_id,
      v_user_id,
      'admin'
    )
    ON CONFLICT DO NOTHING;
    
    -- Create default channels (FIX: use channel_type and valid values)
    INSERT INTO workplace_channels (team_id, name, description, channel_type, created_by)
    VALUES 
      (v_team_id, 'général', 'Canal général pour toute l''équipe', 'public', v_user_id),
      (v_team_id, 'annonces', 'Annonces importantes de l''entreprise', 'public', v_user_id)
    ON CONFLICT DO NOTHING;
    
    v_issues_fixed := v_issues_fixed + 1;
  ELSE
    -- Check if user is a member of the team
    IF NOT EXISTS (
      SELECT 1 FROM workplace_team_members
      WHERE team_id = v_team_id AND user_id = v_user_id
    ) THEN
      INSERT INTO workplace_team_members (team_id, user_id, role)
      VALUES (v_team_id, v_user_id, 'member')
      ON CONFLICT DO NOTHING;
      
      v_issues_fixed := v_issues_fixed + 1;
    END IF;
  END IF;
  
  RETURN json_build_object(
    'success', true,
    'issues_fixed', v_issues_fixed,
    'company_id', v_company_id,
    'company_name', v_company_name,
    'team_id', v_team_id
  );
  
EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION fix_user_workplace_access IS 'Corrige les problèmes d''accès workspace pour l''utilisateur actuel (version corrigée avec channel_type valides)';
