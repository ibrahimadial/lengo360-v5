/*
  # Fix Workplace Posts - Privacy by Channel Membership

  1. Problème
    - Actuellement: Tous les employés de l'entreprise peuvent voir TOUS les posts
    - Les posts ne respectent PAS l'appartenance aux canaux
    
  2. Solution
    - STRICT PRIVACY: Les utilisateurs ne voient QUE les posts des canaux dont ils sont membres
    - Vérification de l'appartenance via workplace_channel_members
    
  3. Security
    - SELECT: Uniquement les posts des canaux où l'utilisateur est membre
    - Les messages directs restent strictement privés (sender/receiver uniquement)
*/

-- Drop existing policies for workplace_posts
DROP POLICY IF EXISTS "Users can view posts in their company" ON workplace_posts;
DROP POLICY IF EXISTS "Users can create posts in their company" ON workplace_posts;
DROP POLICY IF EXISTS "Users can update their own posts" ON workplace_posts;
DROP POLICY IF EXISTS "Users can delete their own posts" ON workplace_posts;
DROP POLICY IF EXISTS "Super admins can delete any post" ON workplace_posts;

-- STRICT PRIVACY: Users can ONLY view posts in channels they are members of
CREATE POLICY "Users can view posts in their member channels"
  ON workplace_posts
  FOR SELECT
  TO authenticated
  USING (
    -- Must be a member of the channel
    channel_id IN (
      SELECT wcm.channel_id 
      FROM workplace_channel_members wcm
      WHERE wcm.user_id = auth.uid()
    )
    -- OR the post is from their employee ID (their own posts)
    OR author_id IN (
      SELECT e.id 
      FROM employees e 
      WHERE e.user_id = auth.uid()
    )
  );

-- Users can create posts ONLY in channels they are members of
CREATE POLICY "Users can create posts in member channels"
  ON workplace_posts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    -- Must be a member of the channel
    channel_id IN (
      SELECT wcm.channel_id 
      FROM workplace_channel_members wcm
      WHERE wcm.user_id = auth.uid()
    )
    -- AND must be their employee ID
    AND author_id IN (
      SELECT e.id 
      FROM employees e 
      WHERE e.user_id = auth.uid()
    )
  );

-- Users can update ONLY their own posts
CREATE POLICY "Users can update own posts"
  ON workplace_posts
  FOR UPDATE
  TO authenticated
  USING (
    author_id IN (
      SELECT e.id 
      FROM employees e 
      WHERE e.user_id = auth.uid()
    )
  )
  WITH CHECK (
    author_id IN (
      SELECT e.id 
      FROM employees e 
      WHERE e.user_id = auth.uid()
    )
  );

-- Users can delete ONLY their own posts
CREATE POLICY "Users can delete own posts"
  ON workplace_posts
  FOR DELETE
  TO authenticated
  USING (
    author_id IN (
      SELECT e.id 
      FROM employees e 
      WHERE e.user_id = auth.uid()
    )
  );

-- Super admins can delete any post (emergency moderation)
CREATE POLICY "Super admins can delete any post"
  ON workplace_posts
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM profiles p
      WHERE p.id = auth.uid() 
      AND p.is_superadmin = true
    )
  );

-- Add comment for clarity
COMMENT ON TABLE workplace_posts IS 
  'CHANNEL-BASED PRIVACY: Users can only see/interact with posts in channels where they are explicitly members. This ensures that private channels remain private and users cannot see conversations they are not part of.';

-- Ensure all employees are automatically added to public general channels
-- This prevents isolation of new employees
DO $$
DECLARE
  v_company record;
  v_channel record;
  v_employee record;
BEGIN
  -- For each company
  FOR v_company IN SELECT DISTINCT id FROM companies LOOP
    -- Get all public general/announcements channels
    FOR v_channel IN 
      SELECT id 
      FROM workplace_channels 
      WHERE company_id = v_company.id 
      AND channel_type = 'public'
      AND (name ILIKE '%général%' OR name ILIKE '%general%' OR name ILIKE '%annonce%' OR name ILIKE '%announcement%')
    LOOP
      -- Add all company employees to this channel if not already members
      FOR v_employee IN 
        SELECT DISTINCT e.id as employee_id, e.user_id
        FROM employees e
        WHERE e.company_id = v_company.id
        AND NOT EXISTS (
          SELECT 1 
          FROM workplace_channel_members wcm 
          WHERE wcm.channel_id = v_channel.id 
          AND wcm.user_id = e.user_id
        )
      LOOP
        INSERT INTO workplace_channel_members (channel_id, user_id, role)
        VALUES (v_channel.id, v_employee.user_id, 'member')
        ON CONFLICT (channel_id, user_id) DO NOTHING;
      END LOOP;
    END LOOP;
  END LOOP;
END $$;
