/*
  # Ajout du champ document_url aux factures fournisseurs

  1. Modifications
    - Ajoute la colonne `document_url` à la table `supplier_invoices`
    - Cette colonne stockera l'URL du PDF uploadé depuis le fournisseur
    - Les factures fournisseurs n'ont plus besoin de génération PDF, on affiche juste le document reçu

  2. Notes
    - Le champ est nullable car les anciennes factures peuvent ne pas avoir de document
    - Les nouveaux uploads seront stockés dans company-assets/supplier-invoices/
*/

-- Ajouter la colonne document_url pour stocker l'URL du PDF uploadé
ALTER TABLE supplier_invoices
ADD COLUMN IF NOT EXISTS document_url text;

-- Ajouter un commentaire pour documenter la colonne
COMMENT ON COLUMN supplier_invoices.document_url IS 'URL du document PDF de la facture fournisseur uploadé depuis le fournisseur';
