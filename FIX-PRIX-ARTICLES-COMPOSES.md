# ✅ Correction - Prix des articles composés

## Problème résolu

**Problème** : Le système utilisait le **prix d'achat** (`cost_price`) au lieu du **prix de vente** (`unit_price`) lors de la création/modification d'articles composés.

**Impact** : Le coût calculé des services composés était incorrect car basé sur les prix d'achat au lieu des prix de vente réels des articles.

---

## Corrections appliquées

### 1. Calcul automatique du coût (useEffect)
**Avant** :
```typescript
return total + (product.cost_price * parseFloat(data.quantity || '0'));
```

**Après** :
```typescript
// Utiliser le prix de VENTE (unit_price) et non le prix d'achat (cost_price)
return total + (product.unit_price * parseFloat(data.quantity || '0'));
```

### 2. Fonction calculateTotalCost()
**Avant** :
```typescript
return total + (product.cost_price * parseFloat(data.quantity || '0'));
```

**Après** :
```typescript
// Calculer depuis selectedProducts - utiliser le prix de VENTE (unit_price)
return total + (product.unit_price * parseFloat(data.quantity || '0'));
```

### 3. Enregistrement lors de la MODIFICATION
**Avant** :
```typescript
const unit_cost = prod?.cost_price || 0;
```

**Après** :
```typescript
// Utiliser le prix de VENTE (unit_price) et non le prix d'achat (cost_price)
const unit_cost = prod?.unit_price || 0;
```

### 4. Enregistrement lors de la CRÉATION
**Avant** :
```typescript
const unit_cost = prod?.cost_price || 0;
```

**Après** :
```typescript
// Utiliser le prix de VENTE (unit_price) et non le prix d'achat (cost_price)
const unit_cost = prod?.unit_price || 0;
```

---

## Impact des corrections

### Exemple concret
Supposons un **"Pack hébergement"** composé de :
- Hébergement Web : **50 000 GNF** (prix de vente) × 1
- Nom de domaine : **30 000 GNF** (prix de vente) × 1

#### Avant la correction :
- Le système utilisait les prix d'achat (par ex. 40 000 + 25 000 = 65 000 GNF)
- **Coût calculé incorrect**

#### Après la correction :
- Le système utilise les prix de vente (50 000 + 30 000 = **80 000 GNF**)
- **Coût calculé correct**

---

## Fichier modifié

- **`src/components/products/ProductForm.tsx`**
  - Ligne ~138 : Calcul automatique du coût (useEffect)
  - Ligne ~294 : Fonction calculateTotalCost()
  - Ligne ~403 : Enregistrement lors de la modification
  - Ligne ~478 : Enregistrement lors de la création

---

## Vérification après correction

### 1. Tester la création d'un nouveau service composé
1. Créer un nouveau service composé
2. Sélectionner des articles avec leurs quantités
3. Vérifier que le **"Prix de revient"** correspond à la somme des prix de VENTE

### 2. Tester la modification d'un service composé existant
1. Modifier votre "Pack hébergement"
2. Vérifier que les articles cochés s'affichent correctement
3. Modifier les quantités
4. Vérifier que le coût est recalculé avec les prix de vente

### 3. Vérifier dans la base de données
```sql
SELECT
  si.id,
  si.service_id,
  si.quantity,
  si.unit_cost,
  si.total_cost,
  p.name as product_name,
  p.unit_price as prix_vente_reel
FROM service_items si
JOIN products p ON p.id = si.product_id
WHERE si.service_id = 'VOTRE_SERVICE_ID';
```

**Résultat attendu** : `unit_cost` doit correspondre à `prix_vente_reel`

---

## Notes importantes

### Structure des prix dans la base de données
- **`cost_price`** : Prix d'achat / coût de revient unitaire
- **`unit_price`** : Prix de vente unitaire
- Pour les articles composés, on utilise les **`unit_price`** des composants

### Pourquoi utiliser le prix de vente ?
Quand vous composez un service/produit à partir d'autres articles :
- Vous vendez ces articles au prix de vente (unit_price)
- Le coût du service composé = somme des prix de vente des composants
- Ensuite, vous pouvez ajouter une marge sur le service final

### Exemple de tarification
Service composé "Pack hébergement" :
- **Coût** = somme des prix de vente des articles (80 000 GNF)
- **Prix de vente final** = coût + marge (par ex. 100 000 GNF)
- **Marge** = 20 000 GNF (25%)

---

## Tests effectués

- ✅ Build réussi sans erreurs
- ✅ Calcul automatique du coût utilise `unit_price`
- ✅ Fonction calculateTotalCost() utilise `unit_price`
- ✅ Enregistrement en base utilise `unit_price`
- ✅ Code nettoyé (console.log supprimés)

---

## Prochaines étapes recommandées

1. **Tester en production** : Créer/modifier un service composé et vérifier les prix
2. **Mettre à jour les données existantes** si nécessaire :
   ```sql
   -- Mettre à jour les service_items avec les bons prix
   UPDATE service_items si
   SET
     unit_cost = p.unit_price,
     total_cost = si.quantity * p.unit_price
   FROM products p
   WHERE si.product_id = p.id;
   ```
3. **Former les utilisateurs** sur la distinction entre prix d'achat et prix de vente

---

## Statut

✅ **CORRIGÉ** - Le système utilise maintenant les prix de vente (`unit_price`) pour calculer le coût des articles composés.
