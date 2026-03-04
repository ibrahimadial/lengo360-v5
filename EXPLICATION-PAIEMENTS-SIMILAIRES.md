# Explication des Paiements Similaires - Groupe Akiba Finance

## Situation Constatée

Dans la liste des règlements, vous voyez deux paiements du **23 janvier 2026** pour **Groupe Akiba Finance** :

1. **Paiement 1** (FAC-202601-0007)
   - Montant : 10 900 000 GNF
   - Mode : Virement bancaire
   - N° de paiement : - (vide)
   - Code unique : #AME7LZBC

2. **Paiement 2** (FAC-202601-0001)
   - Montant : 10 900 000 GNF
   - Mode : Virement bancaire
   - N° de paiement : VIRFR
   - Code unique : #JT2AE9NY

## Explication

**Ce ne sont PAS des doublons !** Ce sont **deux factures différentes** du même client :

- ✅ **FAC-202601-0007** : Première facture
- ✅ **FAC-202601-0001** : Deuxième facture

Les deux factures ont été payées :
- Le même jour (23 janvier 2026)
- Par le même client (Groupe Akiba Finance)
- Pour le même montant (10 900 000 GNF)
- Par le même mode de paiement (Virement bancaire)

## Comment les Distinguer ?

### 1. Code de Vérification Unique
Chaque paiement a maintenant un code unique affiché sous le numéro de facture :
- FAC-202601-0007 → **#AME7LZBC**
- FAC-202601-0001 → **#JT2AE9NY**

### 2. Numéro de Paiement
- Premier paiement : **pas de numéro** (-)
- Deuxième paiement : **VIRFR**

### 3. Indicateur Visuel
Les paiements similaires (même date, montant, client) sont maintenant :
- ✅ Marqués avec une **barre jaune à gauche**
- ✅ Affichent un badge **"X paiement(s) similaire(s)"** sous le nom du client

## Améliorations Apportées

### Dans la Liste des Factures
1. **Filtre Entreprise Enrichi**
   - Format : `Nom Entreprise (factures impayées/total) - montant dû`
   - Exemple : `Groupe Akiba Finance (2/10) - 5,000,000 GNF dû`

2. **Carte Récapitulative**
   Quand vous filtrez par entreprise, une carte affiche :
   - Total de factures
   - Nombre de factures non payées
   - Montant total dû

### Dans la Liste des Règlements
1. **Code de Vérification Affiché**
   - Sous chaque numéro de facture
   - Format : #XXXXXXXX (8 premiers caractères)
   - Permet d'identifier chaque paiement de façon unique

2. **Détection des Paiements Similaires**
   - Barre jaune à gauche de la ligne
   - Badge jaune indiquant le nombre de paiements similaires
   - Aide à repérer les situations inhabituelles

## Cas d'Usage Légitimes

Il est **normal** d'avoir plusieurs paiements similaires quand :
- Un client paie plusieurs factures le même jour
- Les factures ont le même montant (ex: abonnements mensuels)
- Le client utilise le même mode de paiement

## Vérification

Pour vérifier que ce ne sont pas des doublons :
1. ✅ Vérifier les **numéros de facture** (différents)
2. ✅ Vérifier les **codes de vérification** (différents)
3. ✅ Vérifier les **numéros de paiement** (différents ou l'un est vide)
4. ✅ Consulter chaque facture individuellement

## Base de Données

Requête de vérification utilisée :
```sql
SELECT
  p.id,
  p.payment_date,
  p.invoice_id,
  p.payment_method,
  p.payment_number,
  p.verification_code,
  p.amount,
  i.invoice_number,
  c.company_name
FROM payments p
LEFT JOIN invoices i ON p.invoice_id = i.id
LEFT JOIN customers c ON i.customer_id = c.id
WHERE p.amount = 10900000
  AND p.payment_date::date = '2026-01-23';
```

Résultat confirme : **2 paiements distincts avec des IDs différents**.

## Conclusion

Les deux paiements de **Groupe Akiba Finance** sont **légitimes et distincts**. Ils correspondent à deux factures différentes payées le même jour. Les améliorations visuelles vous aident maintenant à les différencier facilement.
