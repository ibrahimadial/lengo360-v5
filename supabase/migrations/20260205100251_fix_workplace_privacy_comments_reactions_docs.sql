/*
  # Fix Workplace - Privacy for Comments, Reactions, and Documents

  1. Problèmes identifiés
    - Comments: Permet de voir TOUS les commentaires de l'entreprise
    - Reactions: Permet de voir TOUTES les réactions (qual=true)
    - Documents: Ignore les champs visibility_type et visible_to_teams
    
  2. Solution
    - STRICT PRIVACY basée sur l'appartenance aux canaux
    - Respect des paramètres de visibilité des documents
    - Isolation complète entre utilisateurs non-membres
    
  3. Security
    - Chaque ressource est accessible UNIQUEMENT si:
      * L'utilisateur est membre du canal associé
      * OU le document est explicitement partagé avec son équipe
      * OU c'est sa propre ressource
*/

-- ==============================================
-- WORKPLACE_COMMENTS: Privacy by Channel Membership
-- ==============================================

-- Drop permissive policies
DROP POLICY IF EXISTS "Users can view comments on posts in their company" ON workplace_comments;
DROP POLICY IF EXISTS "Users can view comments on accessible posts" ON workplace_comments;
DROP POLICY IF EXISTS "Users can create comments" ON workplace_comments;
DROP POLICY IF EXISTS "Users can update their own comments" ON workplace_comments;
DROP POLICY IF EXISTS "Users can delete their own comments" ON workplace_comments;

-- Users can ONLY view comments on posts in channels they are members of
CREATE POLICY "Users can view comments in member channels"
  ON workplace_comments
  FOR SELECT
  TO authenticated
  USING (
    post_id IN (
      SELECT p.id 
      FROM workplace_posts p
      WHERE p.channel_id IN (
        SELECT wcm.channel_id 
        FROM workplace_channel_members wcm
        WHERE wcm.user_id = auth.uid()
      )
    )
  );

-- Users can create comments ONLY on posts in channels they are members of
CREATE POLICY "Users can comment in member channels"
  ON workplace_comments
  FOR INSERT
  TO authenticated
  WITH CHECK (
    post_id IN (
      SELECT p.id 
      FROM workplace_posts p
      WHERE p.channel_id IN (
        SELECT wcm.channel_id 
        FROM workplace_channel_members wcm
        WHERE wcm.user_id = auth.uid()
      )
    )
    AND author_id = auth.uid()
  );

-- Users can update ONLY their own comments
CREATE POLICY "Users can update own comments"
  ON workplace_comments
  FOR UPDATE
  TO authenticated
  USING (author_id = auth.uid())
  WITH CHECK (author_id = auth.uid());

-- Users can delete ONLY their own comments
CREATE POLICY "Users can delete own comments"
  ON workplace_comments
  FOR DELETE
  TO authenticated
  USING (author_id = auth.uid());

-- ==============================================
-- WORKPLACE_REACTIONS: Privacy by Channel Membership
-- ==============================================

-- Drop permissive policies
DROP POLICY IF EXISTS "Users can view reactions" ON workplace_reactions;
DROP POLICY IF EXISTS "Users can manage reactions in their company" ON workplace_reactions;
DROP POLICY IF EXISTS "Users can add reactions" ON workplace_reactions;
DROP POLICY IF EXISTS "Users can remove their reactions" ON workplace_reactions;

-- Users can ONLY view reactions on posts in channels they are members of
CREATE POLICY "Users can view reactions in member channels"
  ON workplace_reactions
  FOR SELECT
  TO authenticated
  USING (
    post_id IN (
      SELECT p.id 
      FROM workplace_posts p
      WHERE p.channel_id IN (
        SELECT wcm.channel_id 
        FROM workplace_channel_members wcm
        WHERE wcm.user_id = auth.uid()
      )
    )
  );

-- Users can add reactions ONLY on posts in channels they are members of
CREATE POLICY "Users can add reactions in member channels"
  ON workplace_reactions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    post_id IN (
      SELECT p.id 
      FROM workplace_posts p
      WHERE p.channel_id IN (
        SELECT wcm.channel_id 
        FROM workplace_channel_members wcm
        WHERE wcm.user_id = auth.uid()
      )
    )
    AND user_id = auth.uid()
  );

-- Users can delete ONLY their own reactions
CREATE POLICY "Users can delete own reactions"
  ON workplace_reactions
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- ==============================================
-- WORKPLACE_DOCUMENTS: Privacy by Visibility Settings
-- ==============================================

-- Drop permissive policies
DROP POLICY IF EXISTS "Company members can view workplace documents" ON workplace_documents;
DROP POLICY IF EXISTS "Users can view documents in their company" ON workplace_documents;
DROP POLICY IF EXISTS "Users can upload documents" ON workplace_documents;
DROP POLICY IF EXISTS "Users can update their own documents" ON workplace_documents;
DROP POLICY IF EXISTS "Users can delete their own documents" ON workplace_documents;
DROP POLICY IF EXISTS "Super admin can delete all company documents" ON workplace_documents;

-- Users can view documents based on visibility settings
CREATE POLICY "Users can view documents by visibility"
  ON workplace_documents
  FOR SELECT
  TO authenticated
  USING (
    -- Own documents
    uploaded_by = auth.uid()
    -- OR public documents in their company
    OR (
      visibility_type = 'public' 
      AND company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
    -- OR documents shared with their team
    OR (
      visibility_type = 'team'
      AND EXISTS (
        SELECT 1 
        FROM workplace_team_members wtm
        WHERE wtm.user_id = auth.uid()
        AND wtm.team_id = ANY(visible_to_teams)
      )
    )
    -- OR documents in their department
    OR (
      visibility_type = 'department'
      AND department_id IN (
        SELECT e.department_id 
        FROM employees e 
        WHERE e.user_id = auth.uid()
      )
    )
    -- OR private documents they uploaded
    OR (
      visibility_type = 'private'
      AND uploaded_by = auth.uid()
    )
  );

-- Users can upload documents in their company
CREATE POLICY "Users can upload documents"
  ON workplace_documents
  FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
    AND uploaded_by = auth.uid()
  );

-- Users can update ONLY their own documents
CREATE POLICY "Users can update own documents"
  ON workplace_documents
  FOR UPDATE
  TO authenticated
  USING (uploaded_by = auth.uid())
  WITH CHECK (uploaded_by = auth.uid());

-- Users can delete ONLY their own documents
CREATE POLICY "Users can delete own documents"
  ON workplace_documents
  FOR DELETE
  TO authenticated
  USING (uploaded_by = auth.uid());

-- Super admins can delete any document in their company
CREATE POLICY "Super admins can delete company documents"
  ON workplace_documents
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM profiles p
      WHERE p.id = auth.uid() 
      AND p.is_superadmin = true
      AND p.company_id = workplace_documents.company_id
    )
  );

-- ==============================================
-- WORKPLACE_POLLS: Privacy via Posts
-- ==============================================

-- Drop existing policies for polls
DROP POLICY IF EXISTS "Users can view polls in their company" ON workplace_polls;
DROP POLICY IF EXISTS "Users can create polls" ON workplace_polls;
DROP POLICY IF EXISTS "Users can update their own polls" ON workplace_polls;
DROP POLICY IF EXISTS "Users can delete their own polls" ON workplace_polls;
DROP POLICY IF EXISTS "Super admins can delete any poll" ON workplace_polls;

-- Users can ONLY view polls on posts in channels they are members of
CREATE POLICY "Users can view polls in member channels"
  ON workplace_polls
  FOR SELECT
  TO authenticated
  USING (
    post_id IN (
      SELECT p.id 
      FROM workplace_posts p
      WHERE p.channel_id IN (
        SELECT wcm.channel_id 
        FROM workplace_channel_members wcm
        WHERE wcm.user_id = auth.uid()
      )
    )
  );

-- Users can create polls ONLY on posts in channels they are members of
CREATE POLICY "Users can create polls in member channels"
  ON workplace_polls
  FOR INSERT
  TO authenticated
  WITH CHECK (
    post_id IN (
      SELECT p.id 
      FROM workplace_posts p
      WHERE p.channel_id IN (
        SELECT wcm.channel_id 
        FROM workplace_channel_members wcm
        WHERE wcm.user_id = auth.uid()
      )
      AND p.author_id IN (
        SELECT e.id 
        FROM employees e 
        WHERE e.user_id = auth.uid()
      )
    )
  );

-- Users can update polls on their own posts
CREATE POLICY "Users can update own polls"
  ON workplace_polls
  FOR UPDATE
  TO authenticated
  USING (
    post_id IN (
      SELECT p.id 
      FROM workplace_posts p
      WHERE p.author_id IN (
        SELECT e.id 
        FROM employees e 
        WHERE e.user_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    post_id IN (
      SELECT p.id 
      FROM workplace_posts p
      WHERE p.author_id IN (
        SELECT e.id 
        FROM employees e 
        WHERE e.user_id = auth.uid()
      )
    )
  );

-- Users can delete polls on their own posts
CREATE POLICY "Users can delete own polls"
  ON workplace_polls
  FOR DELETE
  TO authenticated
  USING (
    post_id IN (
      SELECT p.id 
      FROM workplace_posts p
      WHERE p.author_id IN (
        SELECT e.id 
        FROM employees e 
        WHERE e.user_id = auth.uid()
      )
    )
  );

-- Super admins can delete any poll
CREATE POLICY "Super admins can delete any poll"
  ON workplace_polls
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

-- Add comments for clarity
COMMENT ON TABLE workplace_comments IS 
  'CHANNEL-BASED PRIVACY: Users can only see/add comments on posts in channels where they are members.';

COMMENT ON TABLE workplace_reactions IS 
  'CHANNEL-BASED PRIVACY: Users can only see/add reactions on posts in channels where they are members.';

COMMENT ON TABLE workplace_documents IS 
  'VISIBILITY-BASED PRIVACY: Documents respect visibility_type (public, private, team, department) and visible_to_teams settings.';

COMMENT ON TABLE workplace_polls IS 
  'POST-BASED PRIVACY: Polls are visible only if the associated post is visible (i.e., user is member of the channel).';
