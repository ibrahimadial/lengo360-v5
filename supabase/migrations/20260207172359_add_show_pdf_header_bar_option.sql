/*
  # Add PDF Header Bar Toggle Option

  1. Changes
    - Add `show_pdf_header_bar` column to `company_settings` table
    - Default value is `true` to maintain current behavior
    - Allows companies to show/hide the colored bar at the top of PDF documents

  2. Notes
    - Existing records will have the bar enabled by default
    - This affects all PDF types: invoices, quotes, orders, payroll slips, etc.
*/

-- Add the show_pdf_header_bar column
ALTER TABLE company_settings
ADD COLUMN IF NOT EXISTS show_pdf_header_bar boolean DEFAULT true;

-- Update existing records to have the bar enabled (current behavior)
UPDATE company_settings
SET show_pdf_header_bar = true
WHERE show_pdf_header_bar IS NULL;
