/*
  # Enable realtime for company_network_packs
  
  1. Changes
    - Enable realtime for company_network_packs table
    - Enable realtime for network_pack_payments table
    - This allows frontend components to receive real-time updates when packs are purchased or activated
  
  2. Security
    - No RLS changes needed
*/

-- Enable realtime for company_network_packs
ALTER PUBLICATION supabase_realtime ADD TABLE company_network_packs;

-- Enable realtime for network_pack_payments
DO $$ 
BEGIN
  -- Check if table exists in publication before attempting to add
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND tablename = 'network_pack_payments'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE network_pack_payments;
  END IF;
END $$;
