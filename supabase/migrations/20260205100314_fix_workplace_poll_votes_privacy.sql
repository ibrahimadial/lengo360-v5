/*
  # Fix Workplace Poll Votes - Privacy

  1. Problème
    - "Users can view poll votes" avec qual=true
    - Permet de voir TOUS les votes de TOUS les sondages
    - Même si vous n'êtes pas membre du canal
    
  2. Solution
    - Les votes sont visibles UNIQUEMENT si le poll associé est visible
    - Le poll est visible si le post est dans un canal où vous êtes membre
    
  3. Security
    - SELECT: Uniquement les votes des polls dans vos canaux
    - INSERT: Uniquement voter sur les polls dans vos canaux
*/

-- Drop existing permissive policies
DROP POLICY IF EXISTS "Users can view poll votes" ON workplace_poll_votes;
DROP POLICY IF EXISTS "Users can vote on polls" ON workplace_poll_votes;
DROP POLICY IF EXISTS "Users can change their vote" ON workplace_poll_votes;
DROP POLICY IF EXISTS "Super admins can delete any vote" ON workplace_poll_votes;

-- Users can ONLY view votes on polls in channels they are members of
CREATE POLICY "Users can view votes in member channels"
  ON workplace_poll_votes
  FOR SELECT
  TO authenticated
  USING (
    poll_id IN (
      SELECT poll.id
      FROM workplace_polls poll
      JOIN workplace_posts p ON poll.post_id = p.id
      WHERE p.channel_id IN (
        SELECT wcm.channel_id 
        FROM workplace_channel_members wcm
        WHERE wcm.user_id = auth.uid()
      )
    )
  );

-- Users can vote ONLY on polls in channels they are members of
CREATE POLICY "Users can vote in member channels"
  ON workplace_poll_votes
  FOR INSERT
  TO authenticated
  WITH CHECK (
    poll_id IN (
      SELECT poll.id
      FROM workplace_polls poll
      JOIN workplace_posts p ON poll.post_id = p.id
      WHERE p.channel_id IN (
        SELECT wcm.channel_id 
        FROM workplace_channel_members wcm
        WHERE wcm.user_id = auth.uid()
      )
    )
    AND user_id = auth.uid()
  );

-- Users can change ONLY their own votes
CREATE POLICY "Users can change own votes"
  ON workplace_poll_votes
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Super admins can delete any vote (emergency moderation)
CREATE POLICY "Super admins can delete any vote"
  ON workplace_poll_votes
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
COMMENT ON TABLE workplace_poll_votes IS 
  'CHANNEL-BASED PRIVACY: Poll votes are only visible if the user is a member of the channel where the poll was posted.';
