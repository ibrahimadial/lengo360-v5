/*
  # Mise à jour des valeurs des tranches RTS

  1. Modifications
    - Ajustement des montants des tranches pour des valeurs plus lisibles
    - Tranches basées sur un barème simplifié et pratique
*/

-- Supprimer les anciennes tranches par défaut et les recréer avec de nouvelles valeurs
DO $$
DECLARE
  company_record RECORD;
BEGIN
  -- Pour chaque entreprise
  FOR company_record IN SELECT id FROM companies
  LOOP
    -- Supprimer les anciennes tranches
    DELETE FROM rts_tax_brackets WHERE company_id = company_record.id;
    
    -- Insérer les nouvelles tranches avec des montants plus lisibles
    -- Tranches en GNF adaptées aux salaires réels
    INSERT INTO rts_tax_brackets (company_id, bracket_name, min_amount, max_amount, rate, order_index)
    VALUES
      (company_record.id, 'Tranche 1 - RTS 5%', 0, 1500000, 5.00, 1),
      (company_record.id, 'Tranche 2 - RTS 8%', 1500001, 3000000, 8.00, 2),
      (company_record.id, 'Tranche 3 - RTS 10%', 3000001, 6000000, 10.00, 3),
      (company_record.id, 'Tranche 4 - RTS 15%', 6000001, 12000000, 15.00, 4),
      (company_record.id, 'Tranche 5 - RTS 20%', 12000001, NULL, 20.00, 5);
  END LOOP;
END;
$$;
