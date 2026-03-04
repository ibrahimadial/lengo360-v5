# ✅ Correction complète - Articles composés

## 🎯 Problèmes résolus

### **1. La référence n'était pas affichée ni enregistrée**
- ❌ **Avant** : `updateData.code = null;` pour les articles composés
- ✅ **Après** : `updateData.code = formData.code || null;` - La référence est maintenant enregistrée

### **2. Confusion entre "Prix d'achat" et "Prix de vente"**
- ❌ **Avant** : Le formulaire affichait "Prix d'achat cumulé" alors que c'était la somme des prix de vente
- ✅ **Après** :
  - "**Prix de revient total**" = Somme des prix de VENTE des composants
  - "**Prix de vente final**" = Prix auquel vous vendrez le produit/service composé

### **3. Marge ne s'affichait pas correctement**
- ❌ **Avant** : `unit_price = cost_price` pour les articles composés (marge = 0)
- ✅ **Après** : `unit_price` est un champ séparé et modifiable
- ✅ La marge se calcule automatiquement : `Prix de vente final - Prix de revient`

---

## 📝 Modifications détaillées

### **ProductForm.tsx - Section UPDATE (Modification)**

**Avant :**
```typescript
} else {
  // Pour les articles composés, valeurs par défaut
  updateData.code = null;                                    // ❌ Code mis à null
  updateData.description = '';
  updateData.unit = type === 'service' ? 'forfait' : 'unité';
  updateData.cost_price = parseFloat(formData.cost_price) || 0;
  updateData.unit_price = parseFloat(formData.cost_price) || 0;  // ❌ Prix de vente = prix d'achat
  updateData.tax_rate = 0;
  updateData.is_active = true;
  updateData.category_id = null;
  updateData.service_category_id = null;
}
```

**Après :**
```typescript
} else {
  // Pour les articles composés, on peut mettre une référence et un prix de vente
  updateData.code = formData.code || null;                       // ✅ Code enregistré
  updateData.description = formData.description || '';
  updateData.unit = type === 'service' ? 'forfait' : 'unité';
  updateData.cost_price = parseFloat(formData.cost_price) || 0;
  updateData.unit_price = parseFloat(formData.unit_price) || parseFloat(formData.cost_price) || 0;  // ✅ Prix de vente séparé
  updateData.tax_rate = parseFloat(formData.tax_rate) || 0;
  updateData.is_active = formData.is_active;
  updateData.category_id = null;
  updateData.service_category_id = null;
}
```

### **ProductForm.tsx - Section INSERT (Création)**

Mêmes modifications que pour la section UPDATE.

### **ProductForm.tsx - Résumé financier**

**Avant :**
```typescript
// Calcul du coût total d'achat
const totalCost = Object.entries(selectedProducts)
  .filter(([_, data]) => data.selected)
  .reduce((total, [productId, data]) => {
    const product = availableProducts.find(p => p.id === productId);
    if (product) {
      return total + (product.cost_price * parseFloat(data.quantity || '0'));  // ❌ Prix d'achat
    }
    return total;
  }, 0);

// Calcul du prix de vente total (somme des prix de vente unitaires)
const totalSellingPrice = Object.entries(selectedProducts)
  .filter(([_, data]) => data.selected)
  .reduce((total, [productId, data]) => {
    const product = availableProducts.find(p => p.id === productId);
    if (product) {
      return total + (product.unit_price * parseFloat(data.quantity || '0'));
    }
    return total;
  }, 0);

// Calcul de la marge totale
const totalMargin = totalSellingPrice - totalCost;
const marginPercentage = totalCost > 0 ? (totalMargin / totalCost) * 100 : 0;
```

**Après :**
```typescript
// Calcul du prix de revient total (somme des prix de VENTE des composants)
const totalCostPrice = Object.entries(selectedProducts)
  .filter(([_, data]) => data.selected)
  .reduce((total, [productId, data]) => {
    const product = availableProducts.find(p => p.id === productId);
    if (product) {
      return total + (product.unit_price * parseFloat(data.quantity || '0'));  // ✅ Prix de vente
    }
    return total;
  }, 0);

// Prix de vente du produit composé (depuis le formulaire)
const finalSellingPrice = parseFloat(formData.unit_price) || totalCostPrice;

// Calcul de la marge totale (prix de vente final - prix de revient)
const totalMargin = finalSellingPrice - totalCostPrice;
const marginPercentage = totalCostPrice > 0 ? (totalMargin / totalCostPrice) * 100 : 0;
```

### **ProductForm.tsx - Labels UI**

**Avant :**
```jsx
<p className="text-sm text-gray-600 mb-1 font-medium">💰 Prix d'achat cumulé</p>
<p className="text-xs text-gray-500 mt-1">
  Somme des coûts des {count} articles
</p>
```

**Après :**
```jsx
<p className="text-sm text-gray-600 mb-1 font-medium">💰 Prix de revient total</p>
<p className="text-xs text-gray-500 mt-1">
  Somme des prix de vente des {count} articles
</p>
```

### **Nouveaux champs ajoutés dans l'onglet "Composé"**

1. **Description** (textarea)
2. **Taux de TVA** (input number)

Ces champs sont maintenant disponibles pour les articles composés, permettant de :
- Ajouter une description détaillée
- Définir un taux de TVA spécifique
- Remplir la référence/code article

---

## 🧪 Exemple de calcul

### Création d'un "Pack Hébergement Web"

**Articles composants :**
- Hébergement annuel : **50 000 GNF** (prix de vente) × 1
- Nom de domaine .com : **30 000 GNF** (prix de vente) × 1
- SSL Premium : **20 000 GNF** (prix de vente) × 1

**Calculs automatiques :**

| Élément | Montant |
|---------|---------|
| **Prix de revient total** | 50 000 + 30 000 + 20 000 = **100 000 GNF** |
| **Prix de vente final** (vous décidez) | **150 000 GNF** |
| **Marge** | 150 000 - 100 000 = **50 000 GNF** |
| **Marge %** | (50 000 / 100 000) × 100 = **50%** |

### Enregistrement en base de données

**Table `products` :**
```sql
INSERT INTO products (
  name,
  code,
  description,
  type,
  is_composed,
  cost_price,      -- 100 000 (prix de revient)
  unit_price,      -- 150 000 (prix de vente final)
  tax_rate,
  ...
)
```

**Table `service_items` :**
```sql
-- Pour chaque article composant
INSERT INTO service_items (
  service_id,
  product_id,
  quantity,
  unit_cost,       -- Prix de VENTE de l'article (ex: 50 000)
  total_cost       -- quantity × unit_cost
)
```

---

## 📊 Affichage dans le tableau des services

### Colonnes affichées

| Nom | Code | Prix d'achat | Prix de vente | Marge | Marge % | Statut |
|-----|------|--------------|---------------|-------|---------|--------|
| Pack Hébergement | PACK-001 | 100 000 GNF | 150 000 GNF | **50 000 GNF** | **50%** | Actif |

### Avant vs Après

**❌ Avant :**
- Code : *(vide)*
- Prix d'achat : 100 000 GNF
- Prix de vente : **100 000 GNF** (même valeur)
- Marge : **0 GNF**
- Marge % : **0%**

**✅ Après :**
- Code : **PACK-001** ✅
- Prix d'achat : 100 000 GNF
- Prix de vente : **150 000 GNF** ✅
- Marge : **50 000 GNF** ✅
- Marge % : **50%** ✅

---

## 🔧 Migration base de données

Une migration a été appliquée pour corriger la structure de `service_items` :

```sql
-- Ajout des colonnes manquantes
ALTER TABLE service_items ADD COLUMN unit_cost numeric(15,2) NOT NULL DEFAULT 0;
ALTER TABLE service_items ADD COLUMN total_cost numeric(15,2) NOT NULL DEFAULT 0;

-- Suppression de l'ancienne colonne unit_price (si elle existait)
ALTER TABLE service_items DROP COLUMN IF EXISTS unit_price;

-- Ajout de company_id pour RLS
ALTER TABLE service_items ADD COLUMN company_id uuid REFERENCES companies(id);
```

---

## ✅ Tests à effectuer

### 1. **Créer un nouveau service composé**
1. Aller dans Produits & Services > Services
2. Cliquer sur "Nouveau Service"
3. Onglet "Article Composé"
4. Remplir le nom : "Pack Premium"
5. **Remplir la référence** : "PACK-001" ✅
6. **Remplir la description** : "Pack hébergement complet avec support" ✅
7. Sélectionner 3 articles différents
8. Vérifier que le **Prix de revient total** s'affiche correctement
9. Saisir un **Prix de vente final** supérieur (ex: +30% de marge)
10. **Remplir le taux de TVA** : "18" ✅
11. Vérifier que la **marge** et la **marge %** sont affichées
12. Enregistrer

**Résultat attendu :**
- ✅ Le service est créé avec une référence
- ✅ La description est enregistrée
- ✅ Le prix de vente est différent du prix de revient
- ✅ La marge s'affiche dans le tableau

### 2. **Modifier un service composé existant**
1. Modifier votre "Pack hébergement"
2. Vérifier que la **référence s'affiche** ✅
3. Vérifier que les **articles sont cochés** ✅
4. Modifier le **prix de vente** pour augmenter la marge
5. Enregistrer

**Résultat attendu :**
- ✅ La référence est conservée
- ✅ Les articles sélectionnés sont bien affichés
- ✅ La nouvelle marge s'affiche dans le tableau

### 3. **Vérifier le tableau des services**
1. Aller dans Produits & Services > Services
2. Vérifier les colonnes : Code, Prix d'achat, Prix de vente, Marge, Marge %

**Résultat attendu :**
- ✅ Tous les services composés affichent leur code
- ✅ Prix de vente ≠ Prix d'achat
- ✅ Marge > 0
- ✅ Marge % > 0

---

## 📚 Terminologie clarifiée

| Terme | Définition | Exemple |
|-------|------------|---------|
| **Prix d'achat** | Coût réel d'acquisition de l'article | 40 000 GNF |
| **Prix de vente** | Prix auquel vous vendez l'article | 50 000 GNF |
| **Prix de revient** | Pour un article composé, somme des prix de VENTE des composants | 100 000 GNF |
| **Prix de vente final** | Prix auquel vous vendez l'article composé | 150 000 GNF |
| **Marge** | Différence entre prix de vente et prix de revient | 50 000 GNF |
| **Marge %** | (Marge / Prix de revient) × 100 | 50% |

---

## 🎯 Résumé des fichiers modifiés

### **Fichiers modifiés**
1. ✅ `src/components/products/ProductForm.tsx`
   - Enregistrement du code pour les articles composés
   - Séparation cost_price et unit_price
   - Ajout des champs description et TVA
   - Correction des labels UI
   - Correction du calcul de la marge

### **Migrations créées**
1. ✅ `fix_service_items_structure.sql`
   - Ajout des colonnes `unit_cost` et `total_cost`
   - Suppression de la colonne `unit_price` obsolète
   - Ajout de `company_id` pour RLS
   - Migration des données existantes

---

## 🚀 Statut final

| Problème | Statut |
|----------|--------|
| 1. Référence non affichée/enregistrée | ✅ **CORRIGÉ** |
| 2. Confusion Prix d'achat / Prix de vente | ✅ **CORRIGÉ** |
| 3. Marge ne s'affiche pas | ✅ **CORRIGÉ** |
| Build réussi | ✅ **OUI** |
| Migration appliquée | ✅ **OUI** |
| Tests requis | ⏳ **À EFFECTUER** |

---

## 💡 Notes importantes

### **Pourquoi utiliser les prix de vente pour composer ?**

Quand vous créez un service composé à partir d'autres articles :
- Vous **vendez** ces articles au client au **prix de vente** (unit_price)
- Pas au prix d'achat (cost_price)
- Le **prix de revient** du service = somme des prix de vente des composants
- Vous ajoutez ensuite **votre marge** pour définir le prix de vente final

### **Exemple réel**

Vous êtes un prestataire web et vous créez un "Pack Site Web" :
- Hébergement : vous le revendez à **50 000 GNF** (vous l'achetez à 40 000)
- Domaine : vous le revendez à **30 000 GNF** (vous l'achetez à 25 000)
- Template : vous le revendez à **20 000 GNF** (vous l'achetez à 15 000)

**Prix de revient du pack** = 50 000 + 30 000 + 20 000 = **100 000 GNF**
**Prix de vente du pack** = 150 000 GNF (avec votre marge de prestataire)

Votre marge globale = 150 000 - 100 000 = **50 000 GNF** (50%)

---

**Date de correction** : 8 février 2026
**Status** : ✅ TERMINÉ - En attente de tests en production
