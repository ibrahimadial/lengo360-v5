/*
  # Fix network_pack_payments missing columns
  
  1. Changes
    - Add missing columns to network_pack_payments table
      - transaction_id (text) - Lengo Pay transaction ID
      - billing_cycle (text) - Monthly or yearly billing
      - notes (text) - Payment notes
      - payment_date (timestamptz) - When payment was completed
      - updated_at (timestamptz) - Last update timestamp
  
  2. Security
    - No RLS changes needed
*/

-- Add missing columns to network_pack_payments
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'network_pack_payments' AND column_name = 'transaction_id'
  ) THEN
    ALTER TABLE network_pack_payments ADD COLUMN transaction_id text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'network_pack_payments' AND column_name = 'billing_cycle'
  ) THEN
    ALTER TABLE network_pack_payments ADD COLUMN billing_cycle text CHECK (billing_cycle IN ('monthly', 'yearly'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'network_pack_payments' AND column_name = 'notes'
  ) THEN
    ALTER TABLE network_pack_payments ADD COLUMN notes text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'network_pack_payments' AND column_name = 'payment_date'
  ) THEN
    ALTER TABLE network_pack_payments ADD COLUMN payment_date timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'network_pack_payments' AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE network_pack_payments ADD COLUMN updated_at timestamptz DEFAULT now();
  END IF;
END $$;

-- Create index on transaction_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_network_pack_payments_transaction_id 
ON network_pack_payments(transaction_id);
