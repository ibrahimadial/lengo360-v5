# Correction - Packs & Forfaits dans Nouvelle Facture

## Problème Identifié

Lors de la création d'une nouvelle facture, le filtre **"Packs & Forfaits"** ne faisait pas apparaître les articles composés (packs) et forfaits (prestations composées).

### Symptômes
- Cliquer sur le bouton "Packs & Forfaits" dans le formulaire de facture
- La liste déroulante reste vide malgré l'existence de packs/forfaits dans la base de données
- Les articles simples s'affichent correctement avec le bouton "Articles simples"

## Cause Racine

Dans le fichier `src/components/invoices/InvoiceForm.tsx`, la fonction `fetchPredefinedItems()` (lignes 231-267) chargeait les produits et services **SANS** sélectionner le champ `is_composed`.

### Code Problématique

```typescript
const { data: productsData, error: productsError } = await supabase
  .from('products')
  .select('id, name, description, code, unit_price, tax_rate')  // ❌ Manque is_composed
  .eq('company_id', profileData.company_id)
  .eq('type', 'product')
  .eq('is_active', true)
  .order('name');

const { data: servicesData, error: servicesError } = await supabase
  .from('products')
  .select('id, name, description, code, unit_price, tax_rate')  // ❌ Manque is_composed
  .eq('company_id', profileData.company_id)
  .eq('type', 'service')
  .eq('is_active', true)
  .order('name');
```

### Filtrage Non Fonctionnel

À la ligne 895, le code tente de filtrer selon `is_composed` :

```typescript
const filtered = itemsList.filter(p => articleFilter === 'composed' ? p.is_composed : !p.is_composed);
```

Mais comme `is_composed` n'était pas sélectionné dans la requête, `p.is_composed` était toujours `undefined`, donc :
- **Aucun article** ne correspondait au filtre "Packs & Forfaits"
- Tous les articles apparaissaient dans "Articles simples"

## Solution Appliquée

Ajout du champ `is_composed` dans les deux requêtes :

```typescript
const { data: productsData, error: productsError } = await supabase
  .from('products')
  .select('id, name, description, code, unit_price, tax_rate, is_composed')  // ✅ Ajouté
  .eq('company_id', profileData.company_id)
  .eq('type', 'product')
  .eq('is_active', true)
  .order('name');

const { data: servicesData, error: servicesError } = await supabase
  .from('products')
  .select('id, name, description, code, unit_price, tax_rate, is_composed')  // ✅ Ajouté
  .eq('company_id', profileData.company_id)
  .eq('type', 'service')
  .eq('is_active', true)
  .order('name');
```

## Vérification

### Packs/Forfaits Existants

Requête de vérification :
```sql
SELECT id, name, type, code, is_composed, is_active
FROM products
WHERE is_composed = true
ORDER BY type, name;
```

Résultat : **3 packs/forfaits** trouvés :
1. **Mise à disposition du personnel** (service, sans code)
2. **Mise à disposition du personnel** (service, sans code) - doublon
3. **Pack Hébergement** (service, code: PCKH)

### Autres Formulaires Vérifiés

✅ **QuoteForm** : Déjà corrigé (ligne 224, 232)
✅ **OrderForm** : Déjà corrigé (ligne 166)
❌ **InvoiceForm** : Corrigé maintenant

## Fonctionnement du Filtre

### Articles Simples (par défaut)
- Produits standards : `is_composed = false` ou `is_composed IS NULL`
- Services standards : `is_composed = false` ou `is_composed IS NULL`

### Packs & Forfaits
- Packs (produits composés) : `type = 'product' AND is_composed = true`
- Forfaits (prestations composées) : `type = 'service' AND is_composed = true`

### Affichage Adapté

Selon le mode sélectionné, les libellés changent :

**Mode "Articles simples"** :
- Produit → "Produit"
- Service → "Service"

**Mode "Packs & Forfaits"** :
- Produit → "Pack/Article Composé"
- Service → "Forfait/Prestation"

### Comportement Spécial

Quand un pack/forfait est sélectionné :
- ✅ Badge bleu affiché : "Forfait préétabli - Composition fixe"
- ✅ Description en **lecture seule** (automatique)
- ✅ Prix unitaire **non modifiable** (fixe)
- ✅ Fond bleu clair pour indiquer le mode spécial

## Test de Build

```bash
npm run build
```

Résultat : ✅ **Build réussi** sans erreurs

## Impact

Cette correction permet maintenant de :
- ✅ Sélectionner des packs dans les factures
- ✅ Sélectionner des forfaits dans les factures
- ✅ Différencier visuellement les articles composés des articles simples
- ✅ Garantir la cohérence entre devis, commandes et factures

## Fichiers Modifiés

- `src/components/invoices/InvoiceForm.tsx` (lignes 244 et 254)

## Date de Correction

3 mars 2026
