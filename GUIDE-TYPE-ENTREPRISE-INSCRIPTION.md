# 🏢 Guide : Gestion du Type d'Entreprise à l'Inscription

## 📋 Vue d'ensemble

Le portail admin permet de **contrôler si les utilisateurs peuvent choisir leur type d'entreprise** lors de l'inscription ou si un type par défaut doit être appliqué automatiquement.

## ✅ Fonctionnalité Complète

### Ce qui existe déjà

1. ✅ **Paramètres dans la base de données**
   - `enable_business_type_selection` : Active/désactive le choix
   - `default_business_type` : Type par défaut si choix désactivé

2. ✅ **Interface dans le portail admin**
   - Section "Paramètres de la Plateforme"
   - Toggle pour activer/désactiver le choix
   - Sélection du type par défaut (3 options)

3. ✅ **Application à l'inscription**
   - Masque la sélection si désactivée
   - Applique automatiquement le type par défaut
   - Mise à jour en temps réel via Realtime

## 🎯 Comment l'utiliser

### Étape 1 : Accéder aux paramètres

1. Connectez-vous au **Portail Admin** : `https://portal.lengo360.com`
2. Allez dans **Paramètres de la Plateforme**
3. Faites défiler jusqu'à la section **"Choix du type d'entreprise à l'inscription"**

### Étape 2 : Configuration

#### Option A : Permettre le choix (recommandé)

**Checkbox cochée** : "Choix du type d'entreprise à l'inscription"

- ✅ Les utilisateurs voient 3 options lors de l'inscription :
  - 📦 **Produits** : Commerce de produits physiques
  - 🔧 **Services** : Prestations de services
  - ✨ **Les deux** : Commerce mixte

- **Avantages** :
  - Flexibilité pour les utilisateurs
  - Modules adaptés au type d'activité
  - Meilleure expérience utilisateur

#### Option B : Imposer un type par défaut

**Checkbox décochée** : Masque le choix

Sélectionnez ensuite le **type par défaut** :

1. **📦 Produits** (Bleu)
   - Pour plateformes e-commerce
   - Active : Stock, POS, Entrepôts
   - Désactive : Modules services

2. **🔧 Services** (Orange)
   - Pour plateformes de services
   - Active : Projets, Tâches, Ressources
   - Désactive : Stock, POS

3. **✨ Les deux** (Vert) - *Recommandé*
   - Activité mixte
   - Tous les modules disponibles
   - Maximum de flexibilité

### Étape 3 : Sauvegarder

Cliquez sur **"Enregistrer les paramètres"** en bas de page.

## 🔄 Comportement

### Avec choix activé

```
┌─────────────────────────────────┐
│  Inscription                     │
├─────────────────────────────────┤
│  Informations entreprise         │
│  ...                             │
│                                  │
│  Type d'entreprise :             │
│  ○ Produits                      │
│  ○ Services                      │
│  ● Les deux                      │
│                                  │
│  [S'inscrire]                    │
└─────────────────────────────────┘
```

### Avec choix désactivé (Type par défaut : "Les deux")

```
┌─────────────────────────────────┐
│  Inscription                     │
├─────────────────────────────────┤
│  Informations entreprise         │
│  ...                             │
│                                  │
│  (Type: Les deux - automatique)  │
│                                  │
│  [S'inscrire]                    │
└─────────────────────────────────┘
```

## 💡 Cas d'usage

### Cas 1 : Plateforme multi-activités (Par défaut)

**Configuration** :
- ✅ Choix activé
- Type par défaut : Les deux

**Utilisation** :
Laisse les utilisateurs choisir selon leur activité

### Cas 2 : Plateforme e-commerce pure

**Configuration** :
- ❌ Choix désactivé
- Type par défaut : **Produits**

**Résultat** :
- Toutes les inscriptions créent des comptes "Produits"
- Modules stock/POS activés automatiquement
- Processus d'inscription simplifié

### Cas 3 : Plateforme de services

**Configuration** :
- ❌ Choix désactivé
- Type par défaut : **Services**

**Résultat** :
- Toutes les inscriptions créent des comptes "Services"
- Modules projets/ressources activés
- Interface adaptée aux prestations

### Cas 4 : Marketplace mixte

**Configuration** :
- ❌ Choix désactivé
- Type par défaut : **Les deux**

**Résultat** :
- Tous les modules disponibles
- Pas de restriction
- Maximum de fonctionnalités

## 🔧 Détails techniques

### Base de données

Table : `platform_settings`

```sql
-- Colonnes concernées
enable_business_type_selection BOOLEAN DEFAULT true
default_business_type TEXT DEFAULT 'both'
  CHECK (default_business_type IN ('products', 'services', 'both'))
```

### Migration

Fichier : `20260226223826_add_business_type_toggle_to_platform_settings.sql`

### Frontend

**Portail Admin** : `src/components/platform/PlatformSettingsManager.tsx`
- Lignes 1705-1819 : Interface de configuration

**Page d'inscription** : `src/pages/Register.tsx`
- Ligne 62-63 : États
- Ligne 93-94 : Lecture des paramètres
- Ligne 198-201 : Application du type par défaut
- Ligne 1089+ : Affichage conditionnel

### Realtime

Les changements sont appliqués **en temps réel** :
- Un utilisateur en cours d'inscription verra la mise à jour
- Pas besoin de recharger la page
- Synchronisation automatique via Supabase Realtime

## 📊 Impact sur les modules

### Type "Produits"

**Modules activés** :
- ✅ Produits
- ✅ Stock
- ✅ Entrepôts
- ✅ Point de vente (POS)
- ✅ Commandes fournisseurs

**Modules désactivés** :
- ❌ Services
- ❌ Projets (sauf si ajouté manuellement)

### Type "Services"

**Modules activés** :
- ✅ Services
- ✅ Projets
- ✅ Tâches
- ✅ Ressources

**Modules désactivés** :
- ❌ Stock
- ❌ Point de vente (POS)
- ❌ Entrepôts

### Type "Les deux"

**Modules activés** :
- ✅ Tous les modules disponibles
- ✅ Produits + Services
- ✅ Stock + Projets
- ✅ Maximum de flexibilité

## 🎨 Interface visuelle

### Checkbox principale

```
┌─────────────────────────────────────────┐
│ ☑ Choix du type d'entreprise à         │
│   l'inscription                          │
│                                          │
│   Permet aux utilisateurs de choisir    │
│   leur type d'entreprise lors de        │
│   l'inscription                          │
└─────────────────────────────────────────┘
```

### Sélection du type par défaut (si désactivé)

```
Type d'entreprise par défaut

┌─────────────┬─────────────┬─────────────┐
│  ⦿ Produits │  ○ Services │  ○ Les deux │
│  📦         │  🔧         │  ✨         │
└─────────────┴─────────────┴─────────────┘

Toutes les nouvelles entreprises seront
créées avec ce type par défaut
```

## 🔒 Sécurité

- ✅ Seuls les **admins portail** peuvent modifier ces paramètres
- ✅ Validation côté serveur du type d'entreprise
- ✅ Valeurs restreintes : 'products', 'services', 'both'
- ✅ Impossible de contourner via l'API

## 📝 Recommandations

### Pour la plupart des plateformes

**Laisser le choix activé** (configuration par défaut)
- Meilleure expérience utilisateur
- Adaptation au profil de chaque entreprise
- Flexibilité maximale

### Pour plateformes spécialisées

**Désactiver le choix et imposer un type**
- Simplifie l'inscription
- Interface cohérente
- Évite les erreurs de sélection

### Type par défaut recommandé

**"Les deux"** si vous hésitez
- Pas de limitation fonctionnelle
- Évolution possible du business model
- Convient à 95% des cas

## 🐛 Dépannage

### Le choix ne s'affiche pas/plus

**Vérifier** :
1. Paramètres portail : `enable_business_type_selection = true`
2. Cache navigateur (Ctrl+F5)
3. Console navigateur pour erreurs

### Type par défaut non appliqué

**Vérifier** :
1. `enable_business_type_selection = false`
2. `default_business_type` est défini ('products', 'services' ou 'both')
3. Relancer l'inscription

### Changements non visibles

**Solution** :
- Attendre 2-3 secondes (Realtime)
- Recharger la page d'inscription
- Vérifier la connexion Realtime

## ✅ Checklist de test

- [ ] Activer le choix → 3 options visibles à l'inscription
- [ ] Désactiver le choix → Options masquées à l'inscription
- [ ] Sélectionner "Produits" → Compte créé avec type "products"
- [ ] Sélectionner "Services" → Compte créé avec type "services"
- [ ] Sélectionner "Les deux" → Compte créé avec type "both"
- [ ] Changer pendant une inscription → Mise à jour temps réel
- [ ] Modules activés correspondent au type choisi

---

**Date** : 3 mars 2026
**Status** : ✅ Fonctionnalité complète et opérationnelle
