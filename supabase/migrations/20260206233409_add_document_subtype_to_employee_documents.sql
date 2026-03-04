/*
  # Ajout du sous-type de document pour les contrats et avenants

  1. Modifications
    - Ajouter `document_subtype` à `employee_documents` pour préciser :
      - Pour les contrats : "Contrat initial", "Avenant"
      - Pour d'autres catégories : peut être étendu plus tard
    - Ajouter un index pour performance

  2. Valeurs possibles
    - contract_initial : Contrat de travail initial
    - contract_amendment : Avenant au contrat
    - null : Pas de sous-type (pour les autres catégories)
*/

-- Ajouter la colonne document_subtype
ALTER TABLE employee_documents
ADD COLUMN IF NOT EXISTS document_subtype text;

-- Commentaire pour documenter l'usage
COMMENT ON COLUMN employee_documents.document_subtype IS 'Sous-type du document: contract_initial, contract_amendment, etc.';

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_employee_documents_subtype ON employee_documents(document_subtype) WHERE document_subtype IS NOT NULL;
