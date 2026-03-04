# ✅ Logs de Débogage Activés - Instructions

## 🎯 Objectif

Des logs détaillés ont été ajoutés pour tracer pourquoi le stock ne se met pas à jour après une vente au Point de Vente.

## 📝 Marche à Suivre

### Étape 1 : Ouvrir la Console du Navigateur

**Sur votre navigateur :**
- **Chrome/Edge :** Appuyez sur `F12` ou `Ctrl+Shift+I`
- **Firefox :** Appuyez sur `F12` ou `Ctrl+Shift+K`
- **Safari :** `Cmd+Option+C`

→ Cliquez sur l'onglet **"Console"**

### Étape 2 : Effectuer une Vente de Test

1. Notez le **stock actuel** d'un produit (par exemple : "Stock: 25")
2. Ajoutez **1 unité** de ce produit au panier
3. Procédez au **paiement**
4. **OBSERVEZ la console** pendant toute l'opération

### Étape 3 : Copier les Logs

Vous verrez des logs comme ceci :

```
💳 [PAIEMENT] ========== DÉBUT DU PAIEMENT ==========
💳 [PAIEMENT] Articles dans le panier: [...]
📉 [STOCK] Décrémentation: {...}
✅ [STOCK] Stock mis à jour avec succès
🔄 [LOAD PRODUCTS] Début du rechargement...
📦 [LOAD PRODUCTS] Entrepôts sources: [...]
📊 [LOAD PRODUCTS] Stock levels récupérés: ...
✅ [LOAD PRODUCTS] Produits avec stock mis à jour: ...
💳 [PAIEMENT] ========== FIN DU PAIEMENT ==========
```

**→ Copiez TOUS ces logs** (clic droit → Copier tout ou sélectionnez et Ctrl+C)

### Étape 4 : Vérifier le Résultat

Après le paiement :
- **Le stock affiché a-t-il changé ?**
  - ✅ OUI → Le problème est résolu !
  - ❌ NON → Continuez à l'étape 5

### Étape 5 : Diagnostic Base de Données (SI LE PROBLÈME PERSISTE)

1. Ouvrez le **Dashboard Supabase** : https://supabase.com/dashboard
2. Allez dans **SQL Editor**
3. Utilisez le fichier `debug_stock_pos.sql` fourni
4. **Remplacez** `'REMPLACER_PAR_VOTRE_COMPANY_ID'` par votre vrai `company_id`
5. **Exécutez** les requêtes une par une

**Requêtes importantes :**
- **Requête 1 :** État actuel du stock
- **Requête 2 :** Derniers mouvements de stock
- **Requête 3 :** Vérifier un produit spécifique
- **Requête 7 :** Diagnostic complet de la dernière vente

### Étape 6 : Partager les Résultats

Envoyez-moi :

1. **Les logs de la console** (Étape 3)
2. **Le résultat de la Requête 7** (Diagnostic complet dernière vente)
3. **Ces informations :**
   - Nom du produit testé : _______________
   - Stock AVANT la vente : ___
   - Quantité vendue : ___
   - Stock APRÈS (attendu) : ___
   - Stock APRÈS (affiché) : ___

## 🔍 Ce Que les Logs Vont Révéler

### Cas 1 : Le stock est décrémenté mais pas rechargé
```
✅ [STOCK] Stock mis à jour avec succès
📊 [LOAD PRODUCTS] Stock levels récupérés: 0  ← PROBLÈME ICI
```
→ **Problème :** Les données ne sont pas récupérées depuis la base

### Cas 2 : Le stock n'est pas décrémenté
```
📉 [STOCK] Décrémentation: {stock_avant: 25, stock_après: 24}
❌ [STOCK] Erreur décrémentation: {...}  ← PROBLÈME ICI
```
→ **Problème :** Échec de la mise à jour dans la base de données

### Cas 3 : Le stock est récupéré mais avec l'ancienne valeur
```
✅ [STOCK] Stock mis à jour avec succès
📊 [LOAD PRODUCTS] Détail stock: [{quantity: 25}]  ← ANCIEN !
```
→ **Problème :** Délai de réplication ou cache

### Cas 4 : Tout fonctionne dans les logs mais pas l'affichage
```
✅ [PAIEMENT] Stock rechargé. Produits actuels: [{stock: 24}]
```
→ **Problème :** L'état React n'est pas reflété dans l'interface

## 📂 Fichiers Fournis

1. **`DEBUG-POS-STOCK-LOGS.md`** : Guide complet de débogage
2. **`debug_stock_pos.sql`** : Requêtes SQL de diagnostic
3. **`LOGS-ACTIVES-INSTRUCTIONS.md`** : Ce fichier (instructions simples)

## ⚡ Action Rapide (1 minute)

```
1. F12 (ouvrir console)
2. Vendre 1 produit
3. Copier les logs
4. Me les envoyer
```

## 🎓 Comprendre les Symboles

| Symbole | Signification |
|---------|---------------|
| 💳 | Paiement / Transaction |
| 📉 | Décrémentation du stock |
| ✅ | Opération réussie |
| ❌ | Erreur critique |
| 🔄 | Rechargement en cours |
| 📦 | Informations sur les entrepôts |
| 📊 | Données de stock |
| 🏁 | Fin d'opération |

## 🚨 Important

Ces logs sont **temporaires** pour le débogage. Une fois le problème identifié et résolu, ils seront **retirés** pour optimiser les performances.

## ✉️ Contact

Une fois que vous avez les logs, partagez-les avec :
- **Les logs console complets** (entre les lignes de début/fin)
- **Le résultat SQL de la Requête 7**
- **Les informations du produit testé**

Cela permettra d'identifier précisément où se situe le problème !

---

**Date d'activation :** 2026-02-16
**Fichiers modifiés :** `src/components/pos/POSManager.tsx`
**Logs ajoutés :** Décrémentation stock + Rechargement produits + Début/Fin paiement
