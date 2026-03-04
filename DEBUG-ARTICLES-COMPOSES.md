# 🔍 Debug - Articles Composés ne s'affichent pas en édition

## Problème identifié et corrections appliquées

### ✅ Corrections effectuées :

1. **Synchronisation améliorée** : Les `selectedProducts` se synchronisent maintenant APRÈS le chargement complet de `availableProducts`

2. **Vérification de l'existence des produits** : On vérifie maintenant que chaque produit composant existe dans la liste des produits disponibles avant de le cocher

3. **Logs de débogage ajoutés** : Des console.log permettent de tracer le flux de données

---

## 🧪 Comment tester et déboguer

### Étape 1 : Ouvrir la console du navigateur
1. Appuyez sur **F12** (Chrome, Firefox, Edge)
2. Allez dans l'onglet **Console**

### Étape 2 : Modifier un service/produit composé
1. Cliquez sur **"Modifier"** sur votre "Pack hébergement"
2. Regardez les logs dans la console :

```
📦 Articles disponibles pour composition: X
Articles composants chargés: [...]
Synchronisation - componentItems: X availableProducts: Y
Produit [Nom] ([ID]) existe: true/false
Articles sélectionnés après synchronisation: {...}
```

### Étape 3 : Analyser les logs

#### ✅ Cas normal (fonctionne) :
```
📦 Articles disponibles pour composition: 5
Articles composants chargés: [{product_id: "xxx", quantity: 2}, ...]
Synchronisation - componentItems: 2 availableProducts: 5
Produit Hébergement Web (xxx) existe: true
Produit Nom de domaine (yyy) existe: true
Articles sélectionnés après synchronisation: {xxx: {selected: true, quantity: "2"}, ...}
```

#### ❌ Cas problématique :
```
📦 Articles disponibles pour composition: 0
Articles composants chargés: [{...}]
Synchronisation - componentItems: 2 availableProducts: 0
```
**Problème** : Aucun article disponible = les articles composants ne peuvent pas être cochés

**Solution** : Vérifiez que vous avez des articles SIMPLES actifs dans votre base de données

---

## 🔧 Vérifications à faire si le problème persiste

### 1. Vérifier que le produit est bien marqué comme "composé"

```sql
SELECT id, name, is_composed, type
FROM products
WHERE name LIKE '%Pack hébergement%';
```

**Résultat attendu** : `is_composed = true`

### 2. Vérifier les articles composants enregistrés

```sql
SELECT
  si.id,
  si.service_id,
  si.product_id,
  si.quantity,
  p.name as product_name,
  p.is_active
FROM service_items si
JOIN products p ON p.id = si.product_id
WHERE si.service_id = 'VOTRE_SERVICE_ID';
```

**Points à vérifier** :
- Les `product_id` existent dans la table `products`
- Les produits composants ont `is_active = true`
- Les produits composants ont `is_composed = false` (ce sont des articles simples)

### 3. Vérifier les articles disponibles

```sql
SELECT id, name, type, is_composed, is_active
FROM products
WHERE company_id = 'VOTRE_COMPANY_ID'
  AND is_active = true
  AND is_composed = false
ORDER BY name;
```

**Résultat attendu** : Une liste d'articles simples actifs

---

## 🚨 Problèmes courants et solutions

### Problème 1 : "Aucun article disponible pour composition"
**Cause** : Pas d'articles simples actifs dans la base de données
**Solution** : Créez d'abord des articles simples (produits ou services) avant de créer des articles composés

### Problème 2 : Articles composants désactivés
**Cause** : Les articles qui composent votre service ont été désactivés
**Solution** : Réactivez les articles composants ou remplacez-les par d'autres articles actifs

### Problème 3 : Type d'entreprise incompatible
**Cause** : Une entreprise de type "product" ne peut utiliser que des produits comme composants
**Solution** : Vérifiez que le `business_type` de votre entreprise correspond à vos besoins

### Problème 4 : Articles composés utilisés comme composants
**Cause** : Vous essayez d'utiliser un article composé dans un autre article composé
**Solution** : Seuls les articles SIMPLES peuvent être utilisés comme composants

---

## 📋 Checklist de dépannage

- [ ] Ouvrir la console et vérifier les logs
- [ ] Confirmer que `availableProducts.length > 0`
- [ ] Confirmer que `componentItems.length > 0`
- [ ] Vérifier que les produits existent : `productExists: true`
- [ ] Vérifier que `is_composed = true` pour le produit/service édité
- [ ] Vérifier que les articles composants ont `is_active = true`
- [ ] Vérifier que les articles composants ont `is_composed = false`

---

## 💡 Si tout est correct mais ça ne fonctionne toujours pas

1. **Rafraîchir complètement la page** (Ctrl+F5 ou Cmd+Shift+R)
2. **Vider le cache du navigateur**
3. **Vérifier qu'il n'y a pas d'erreurs dans la console**
4. **Regarder l'onglet Network** pour voir si les requêtes SQL passent bien

---

## 📸 Captures d'écran attendues

### Console normale :
```
📦 Articles disponibles pour composition: 5
   businessType: "both"
   totalArticles: 7
   articlesSimples: 5
   articlesComposes: 2

Articles composants chargés: [
  {product_id: "...", product_name: "Article 1", quantity: 2},
  {product_id: "...", product_name: "Article 2", quantity: 1}
]

Synchronisation - componentItems: 2 availableProducts: 5
Produit Article 1 (...) existe: true
Produit Article 2 (...) existe: true
Articles sélectionnés après synchronisation: { ... }
```

Si vous voyez ces logs, les articles devraient être cochés ! 🎉

---

## 🆘 Besoin d'aide ?

Partagez-moi :
1. Les logs complets de la console
2. Le nombre d'articles disponibles
3. Le nombre d'articles composants
4. Si les produits "existent: true/false"

Cela m'aidera à identifier le problème exact !
