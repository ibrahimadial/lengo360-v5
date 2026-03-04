# Correction Erreur 400 - Statistiques de Paiements

## Problème rencontré

### Erreur dans la console
```
Failed to load resource: the server responded with a status of 400 ()
Erreur de requête: Object
Erreur lors du chargement des statistiques: Object
```

### Requête problématique
```javascript
payments?select=*,invoices(invoice_number,invoice_date,due_date,customer_id,customers(name,company_name)),customers(name,company_name)
```

## Causes identifiées

### 1. Double jointure avec la table `customers`
- **Problème**: La requête essayait de joindre `customers` deux fois :
  - Une fois via `invoices.customers`
  - Une fois directement depuis `payments.customers`
- **Impact**: Supabase retournait une erreur 400 (Bad Request)

### 2. Mauvais nom de colonne
- **Problème**: La requête demandait `invoice_date` mais la colonne s'appelle `issue_date`
- **Impact**: Erreur SQL si la première erreur était résolue

## Solutions appliquées

### 1. Requête Supabase corrigée

**AVANT (ERREUR 400)**:
```javascript
.select(`
  *,
  invoices (
    invoice_number,
    invoice_date,        // ❌ Colonne inexistante
    due_date,
    customer_id,
    customers (          // ❌ Jointure imbriquée
      name,
      company_name
    )
  ),
  customers (            // ❌ Jointure en double
    name,
    company_name
  )
`)
```

**APRÈS (CORRIGÉ)** :
```javascript
.select(`
  *,
  invoices (
    invoice_number,
    issue_date,          // ✅ Nom correct
    due_date,
    customer_id
  ),
  customer:customers!payments_customer_id_fkey (  // ✅ Jointure unique et explicite
    name,
    company_name
  )
`)
```

### 2. Code d'accès aux données corrigé

**AVANT**:
```javascript
const customerName =
  p.invoices?.customers?.company_name ||
  p.invoices?.customers?.name ||
  p.customers?.company_name ||
  p.customers?.name ||
  'Client inconnu';
```

**APRÈS**:
```javascript
const customerName =
  p.customer?.company_name ||
  p.customer?.name ||
  'Client inconnu';
```

### 3. Logs de débogage ajoutés

```javascript
console.log('Filtre de date appliqué:', filterDate, 'pour période:', selectedPeriod);
console.log('Paiements bruts récupérés:', paymentsData?.length || 0);
console.log('Paiements après filtrage:', payments?.length || 0);
```

## Structure de la table `invoices`

Colonnes importantes identifiées :
- `invoice_number` (text)
- `issue_date` (date) - **PAS `invoice_date`**
- `due_date` (date)
- `customer_id` (uuid)

## Tests effectués

### Requête SQL validée
```sql
SELECT
  p.id,
  p.amount,
  p.payment_date,
  p.payment_method,
  p.status,
  i.invoice_number,
  i.issue_date,
  i.due_date,
  c.name as customer_name,
  c.company_name as customer_company_name
FROM payments p
LEFT JOIN invoices i ON i.id = p.invoice_id
LEFT JOIN customers c ON c.id = p.customer_id
WHERE p.company_id = 'xxx'
ORDER BY p.payment_date DESC;
```

**Résultat** : ✅ 7 paiements récupérés pour EASY LINK GUINEA

## Résultat attendu

Après ces corrections, l'utilisateur devrait voir :

1. **Plus d'erreur 400** dans la console
2. **Chargement des statistiques** avec les données correctes
3. **Affichage des clients** avec leurs noms/raisons sociales
4. **Badge de compteur** affichant "7 règlements" (ou le nombre correspondant à la période)

## Instructions pour l'utilisateur

1. **Rafraîchir la page** (F5 ou Ctrl+R)
2. **Ouvrir la console** (F12) pour vérifier les logs
3. **Aller sur "Statistiques des Règlements"**
4. **Vérifier** :
   - Aucune erreur 400 dans la console
   - Logs affichant : "Paiements bruts récupérés: 7" (ou plus)
   - Affichage des statistiques avec les données

5. **Sélectionner "Toutes les données"** dans le menu déroulant pour voir tous les paiements

## Logs attendus dans la console

```
Filtre de date appliqué: 2026-01-24 pour période: month
Paiements bruts récupérés: 5
Paiements après filtrage: 5
```

Ou si "Toutes les données" est sélectionné :
```
Paiements bruts récupérés: 7
Paiements après filtrage: 7
```

## Fichiers modifiés

- `src/components/payments/PaymentStatistics.tsx`
  - Correction de la requête Supabase
  - Correction du nom de colonne `invoice_date` → `issue_date`
  - Correction de la jointure avec `customers`
  - Ajout de logs de débogage
  - Amélioration de l'interface utilisateur

## Build

✅ Build réussi sans erreurs
✅ Aucune erreur TypeScript
✅ Application prête pour le déploiement

## Prochaines étapes

Si le problème persiste :
1. Vider le cache du navigateur (Ctrl+Shift+Delete)
2. Faire un "Hard Refresh" (Ctrl+F5)
3. Vérifier les permissions RLS sur la table `payments`
4. Vérifier la console pour d'autres erreurs
