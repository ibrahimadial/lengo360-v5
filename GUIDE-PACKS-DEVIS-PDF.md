# 📦 Guide : Afficher le nom des Packs dans les Devis PDF

## ✅ Ce qui a été implémenté

### 1. Base de données
- ✅ Ajout de `parent_product_id` dans `quote_items` (référence au pack)
- ✅ Ajout de `parent_product_name` dans `quote_items` (nom du pack)
- ✅ Migration automatique des devis existants

### 2. Formulaire de devis (QuoteForm.tsx)
- ✅ Enregistrement automatique du nom du pack lors de la sélection

### 3. Visualisation PDF
- ✅ **QuotePDFViewer.tsx** : Affichage du nom du pack en haut du tableau
- ✅ **PublicQuote.tsx** : Affichage du nom du pack dans les devis publics
- ✅ Console logs pour le débogage

## 🎨 Apparence dans le PDF

Le nom du pack est affiché **sur la même ligne** que "Montants exprimés en Francs Guinéen" :

```
📦 Pack Hébergement Premium          Montants exprimés en Francs Guinéen
─────────────────────────────────────────────────────────────────────────
N°  Nom / Description          Qté   Prix U. HT   Remise (%)   TVA (%)   TTC
─────────────────────────────────────────────────────────────────────────
1   Serveur dédié              1     500 000                   18%       590 000
2   Certificat SSL             1      50 000                   18%        59 000
3   Support technique          1     100 000                   18%       118 000
─────────────────────────────────────────────────────────────────────────
```

### Caractéristiques visuelles :
- 📦 Emoji pack + nom en **bleu** à gauche
- "Montants exprimés en..." reste à droite
- Économie d'espace dans le PDF
- Vue d'ensemble claire du pack

### Si plusieurs packs :
```
📦 2 Packs inclus                    Montants exprimés en Francs Guinéen
```

## 🧪 Comment tester

### Option 1 : Créer un nouveau devis avec pack
1. Aller dans **Ventes > Devis**
2. Cliquer sur **"Nouveau Devis"**
3. Sélectionner l'onglet **"Packs & Forfaits"**
4. Choisir un pack composé dans le menu déroulant
5. Le pack sera décomposé automatiquement
6. Cliquer sur **"Aperçu PDF"**
7. ✨ Le nom du pack devrait apparaître en haut à gauche !

### Option 2 : Vérifier les données
1. Ouvrir la console du navigateur (F12)
2. Aller dans **Ventes > Devis**
3. Cliquer sur un devis avec pack
4. Cliquer sur **"Aperçu PDF"**
5. Dans la console, chercher :
   - `📦 Items chargés pour le PDF:` - liste des items
   - `📦 Génération PDF avec items:` - items avec parent pack

## 🔍 Débogage

### Les packs ne s'affichent pas ?

#### Vérifiez dans la console :
```javascript
📦 Items chargés pour le PDF: [...]
📦 Génération PDF avec items: [...]
```

#### Si `parent_product_name` est `null` ou `undefined` :
- **Cause** : Devis créé avant la mise à jour
- **Solution** : Créer un nouveau devis avec un pack

#### Vérifier dans la base de données :
```sql
-- Voir les items avec leur pack parent
SELECT
  qi.name as item_name,
  qi.parent_product_name,
  qi.parent_product_id
FROM quote_items qi
WHERE qi.quote_id = 'VOTRE_QUOTE_ID';
```

## 📝 Migration automatique

Une migration a été exécutée pour mettre à jour les devis existants :
- Détecte automatiquement les items qui appartiennent à des packs
- Met à jour `parent_product_id` et `parent_product_name`
- Fonctionne pour tous les devis existants contenant des packs

## 🎯 Prochaines étapes

### Pour voir les packs dans vos PDF :

**Méthode recommandée** : Créer un nouveau devis
1. Produits & Services > Créer un pack composé
2. Ventes > Nouveau Devis
3. Ajouter le pack au devis
4. Générer le PDF

**Si vous avez des anciens devis** :
Les anciens devis ont été mis à jour automatiquement par la migration.
Si certains ne fonctionnent pas, recréez-les.

## 🐛 Logs de débogage

Les logs suivants sont actuellement actifs (à supprimer en production) :

**Dans QuotePDFViewer.tsx** :
```javascript
console.log('📦 Items chargés pour le PDF:', items);
console.log('📦 Génération PDF avec items:', ...);
```

**Pour supprimer les logs** :
```bash
npm run remove-logs
```

## ✨ Fonctionnalités

- ✅ Affichage du nom du pack en haut à gauche
- ✅ Support de plusieurs packs dans un même devis
- ✅ Affichage compact ("📦 2 Packs inclus" si plusieurs)
- ✅ Affichage cohérent sur PDF privé et public
- ✅ Migration automatique des données existantes
- ✅ Logs de débogage pour faciliter le dépannage

## 📞 Support

Si les packs ne s'affichent toujours pas :
1. Vérifiez la console du navigateur
2. Vérifiez que le pack a bien des `service_items`
3. Créez un nouveau devis pour tester
4. Consultez les logs de migration dans Supabase

---

**Date de mise à jour** : Février 2026
**Version** : 2.0.0 (Affichage en haut du tableau)
