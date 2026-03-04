/*
  # Add public link to job postings

  1. Changes
    - Add `public_link` column to `job_postings` table to store public application URL
    - Allow companies to generate public links for job applications
*/

-- Add public_link column to job_postings
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'job_postings' AND column_name = 'public_link'
  ) THEN
    ALTER TABLE job_postings ADD COLUMN public_link text;
  END IF;
END $$;
