# 🔍 Guide de Débogage - Stock POS Non Mis à Jour

## ✅ Logs de Débogage Activés

Des logs détaillés ont été ajoutés pour tracer tout le processus de vente et de mise à jour du stock.

## 📋 Comment Utiliser les Logs

### 1. Ouvrir la Console du Navigateur

**Dans Chrome/Edge :**
- Appuyez sur `F12` ou `Ctrl+Shift+I` (Windows/Linux)
- Appuyez sur `Cmd+Option+I` (Mac)
- Ou clic droit → Inspecter → Onglet "Console"

**Dans Firefox :**
- Appuyez sur `F12` ou `Ctrl+Shift+K` (Windows/Linux)
- Appuyez sur `Cmd+Option+K` (Mac)
- Ou clic droit → Inspecter → Onglet "Console"

### 2. Effectuer une Vente de Test

1. Notez le stock actuel d'un produit (exemple: "Stock: 25")
2. Ajoutez 1 unité au panier
3. Procédez au paiement
4. **REGARDEZ la console pendant toute l'opération**

### 3. Analyser les Logs

Vous verrez une séquence complète comme ceci :

```
💳 [PAIEMENT] ========== DÉBUT DU PAIEMENT ==========
💳 [PAIEMENT] Articles dans le panier: [{nom: "Produit X", product_id: "...", quantité: 1, stock_actuel: 25}]

📉 [STOCK] Décrémentation: {
  produit: "Produit X",
  product_id: "...",
  warehouse_id: "...",
  stock_avant: 25,
  quantité_vendue: 1,
  stock_après: 24
}
✅ [STOCK] Stock mis à jour avec succès
✅ [STOCK] Mouvement enregistré

🔄 [PAIEMENT] Rechargement du stock...

🔄 [LOAD PRODUCTS] Début du rechargement...
📦 [LOAD PRODUCTS] Entrepôts sources: ["warehouse-id-1", "warehouse-id-2"]
📋 [LOAD PRODUCTS] Nombre de produits: 15
📊 [LOAD PRODUCTS] Stock levels récupérés: 20
📊 [LOAD PRODUCTS] Détail stock: [{product_id: "...", warehouse_id: "...", quantity: 24}, ...]
📦 [LOAD PRODUCTS] Produit "Produit X": {
  product_id: "...",
  stocks: [{warehouse_id: "...", quantity: 24}],
  total: 24
}
✅ [LOAD PRODUCTS] Produits avec stock mis à jour: 15
🏁 [LOAD PRODUCTS] Terminé

✅ [PAIEMENT] Stock rechargé. Produits actuels: [{nom: "Produit X", stock: 24}, ...]
💳 [PAIEMENT] ========== FIN DU PAIEMENT ==========
```

## 🔍 Points Clés à Vérifier

### ✅ Scénario Normal (TOUT FONCTIONNE)

1. **Décrémentation** :
   ```
   ✅ [STOCK] Stock mis à jour avec succès
   ✅ [STOCK] Mouvement enregistré
   ```
   → Le stock est bien décrémenté dans la base de données

2. **Rechargement** :
   ```
   📊 [LOAD PRODUCTS] Détail stock: [{..., quantity: 24}, ...]
   ```
   → Les données récupérées montrent le nouveau stock (24)

3. **Mise à jour État** :
   ```
   ✅ [PAIEMENT] Stock rechargé. Produits actuels: [{..., stock: 24}]
   ```
   → L'état React est mis à jour avec le nouveau stock

4. **Affichage** :
   - Après la fin de ces logs, le produit doit afficher "Stock: 24"

### ❌ Scénarios de Problème

#### Problème 1 : Erreur de Décrémentation
```
📉 [STOCK] Décrémentation: {...}
❌ [STOCK] Erreur décrémentation: {code: "...", message: "..."}
```
**Signification :** Le stock n'a pas été mis à jour dans la base
**Cause possible :** Problème RLS, permissions manquantes, contrainte violée

#### Problème 2 : Stock Non Récupéré
```
🔄 [LOAD PRODUCTS] Début du rechargement...
📊 [LOAD PRODUCTS] Stock levels récupérés: 0
```
**Signification :** Aucun stock n'est récupéré depuis la base
**Cause possible :** Problème RLS sur `stock_levels`, entrepôt mal assigné

#### Problème 3 : Stock Récupéré Mais Ancien
```
📊 [LOAD PRODUCTS] Détail stock: [{..., quantity: 25}, ...]  ← ANCIEN !
📦 [LOAD PRODUCTS] Produit "X": {total: 25}  ← ANCIEN !
```
**Signification :** Le stock récupéré ne reflète pas la décrémentation
**Cause possible :** Transaction non commitée, cache base de données

#### Problème 4 : État Non Mis à Jour
```
✅ [PAIEMENT] Stock rechargé. Produits actuels: [{..., stock: 25}]  ← ANCIEN !
```
**Signification :** loadProducts() a reçu l'ancien stock
**Cause possible :** Délai de réplication, problème await

## 📊 Informations à Partager

Si le problème persiste, copiez et envoyez ces informations :

### 1. Logs Complets de la Console
Copiez TOUS les logs entre :
```
💳 [PAIEMENT] ========== DÉBUT DU PAIEMENT ==========
```
et
```
💳 [PAIEMENT] ========== FIN DU PAIEMENT ==========
```

### 2. État du Produit
- **Nom du produit testé :** _________________
- **Stock AVANT la vente :** _________________
- **Quantité vendue :** _________________
- **Stock ATTENDU après :** _________________
- **Stock AFFICHÉ après :** _________________

### 3. Configuration
- **Boutique utilisée :** _________________
- **Entrepôts assignés :** _________________
- **Type de produit :** □ Physique  □ Service
- **track_stock activé :** □ Oui  □ Non

## 🛠️ Tests Additionnels

### Test 1 : Vérifier Directement dans la Base

Ouvrez le Dashboard Supabase et exécutez :

```sql
-- Vérifier le stock d'un produit spécifique
SELECT
  p.name,
  p.id as product_id,
  sl.warehouse_id,
  w.name as warehouse_name,
  sl.quantity,
  sl.updated_at
FROM products p
LEFT JOIN stock_levels sl ON sl.product_id = p.id
LEFT JOIN warehouses w ON w.id = sl.warehouse_id
WHERE p.name = 'NOM_DE_VOTRE_PRODUIT'
AND p.company_id = 'VOTRE_COMPANY_ID'
ORDER BY sl.updated_at DESC;
```

**Résultat attendu :**
- Si `quantity = 24` → Le stock a bien été décrémenté dans la base
- Si `quantity = 25` → Le problème vient de la décrémentation
- Si `updated_at` est ancien → La mise à jour n'a pas eu lieu

### Test 2 : Vérifier les Mouvements de Stock

```sql
-- Vérifier les mouvements récents
SELECT
  p.name,
  sm.movement_type,
  sm.quantity,
  sm.warehouse_id,
  w.name as warehouse_name,
  sm.reference_type,
  sm.notes,
  sm.created_at
FROM stock_movements sm
JOIN products p ON p.id = sm.product_id
LEFT JOIN warehouses w ON w.id = sm.warehouse_id
WHERE p.name = 'NOM_DE_VOTRE_PRODUIT'
AND sm.company_id = 'VOTRE_COMPANY_ID'
ORDER BY sm.created_at DESC
LIMIT 10;
```

**Résultat attendu :**
- Une ligne avec `movement_type = 'out'` et `quantity = 1`
- `reference_type = 'sale'`
- `notes` contenant "Vente PDV"
- `created_at` = moment de la vente

### Test 3 : Vérifier les RLS Policies

```sql
-- Vérifier si vous pouvez lire le stock
SELECT * FROM stock_levels
WHERE company_id = 'VOTRE_COMPANY_ID'
LIMIT 5;
```

**Si erreur "permission denied" :**
→ Problème RLS sur `stock_levels`

**Si résultat vide mais vous avez des produits :**
→ Problème d'assignation entrepôts ou données manquantes

## 🎯 Diagnostic Rapide

| Symptôme | Cause Probable | Solution |
|----------|---------------|----------|
| ❌ `[STOCK] Erreur décrémentation` | RLS trop restrictif | Vérifier policies `stock_levels` |
| ❌ `Stock levels récupérés: 0` | Aucun stock en base | Créer stock initial pour les produits |
| ❌ Stock récupéré = ancien stock | Délai réplication | Ajouter délai ou vérifier transaction |
| ✅ Logs OK mais affichage ancien | Problème React state | Forcer re-render ou vérifier useEffect |
| ❌ Erreur au chargement page | Missing imports | Exécuter `npm install` |

## 🚀 Actions Immédiates

1. **Ouvrez la console** (F12)
2. **Effectuez une vente**
3. **Copiez les logs complets**
4. **Vérifiez la base de données** avec les requêtes SQL ci-dessus
5. **Partagez les résultats**

## 📝 Template de Rapport

Copiez ce template et remplissez-le :

```
=== RAPPORT DE DÉBOGAGE STOCK POS ===

Date/Heure: [YYYY-MM-DD HH:MM]

1. PRODUIT TESTÉ
   - Nom: _______________
   - Stock avant: ___
   - Quantité vendue: ___
   - Stock attendu: ___
   - Stock affiché: ___

2. LOGS CONSOLE
   [Coller ICI tous les logs entre les lignes de début/fin]

3. VÉRIFICATION BASE DE DONNÉES
   - Query stock_levels: [Résultat]
   - Query stock_movements: [Résultat]

4. COMPORTEMENT OBSERVÉ
   [Décrire ce qui se passe exactement]

5. ERREURS VISIBLES
   [Y a-t-il des erreurs rouges dans la console ?]
```

---

**Note :** Ces logs sont temporaires pour le débogage. Une fois le problème résolu, ils seront retirés pour optimiser les performances.
