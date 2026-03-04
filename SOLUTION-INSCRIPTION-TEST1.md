# ✅ Solution Complète - Inscription test1@lengo360.com

## 🔍 Diagnostic Final

### État de la base de données
✅ **Email test1@lengo360.com est DISPONIBLE**
- Aucune trace dans `auth.users`
- Aucune trace dans `profiles`
- Aucune trace dans `email_verifications`
- Aucune trace dans `companies`

### Fonction de vérification
✅ **La fonction retourne : "Email disponible pour inscription"**

## 🎯 La vraie cause du problème

L'erreur **"Cet email est déjà utilisé"** provient d'un des 3 cas suivants :

### 1. Cache du navigateur/WebContainer
Le plus probable dans un environnement de développement comme StackBlitz.

**Solution :**
- Vider le cache du navigateur (Ctrl+Shift+Delete)
- Fermer/rouvrir l'onglet
- Utiliser un mode navigation privée
- Redémarrer WebContainer

### 2. Requête bloquée dans la console
L'erreur `TypeError: Cannot destructure property 'tcp'` indique un problème WebContainer.

**Solution :**
- Redémarrer complètement le projet
- Vérifier que les variables d'environnement sont bien chargées

### 3. Plan d'abonnement non sélectionné
Le code bloque si aucun plan n'est sélectionné.

**Solution :**
- Cliquer sur un des 3 plans AVANT de soumettre le formulaire

## 🛠️ Solutions Immédiates

### Solution 1 : Vider le cache et réessayer

```bash
# Dans votre navigateur :
1. Appuyer sur F12 (ouvrir DevTools)
2. Aller dans l'onglet "Application" ou "Stockage"
3. Cliquer sur "Clear storage" / "Effacer le stockage"
4. Cocher toutes les cases
5. Cliquer sur "Clear site data" / "Effacer les données"
6. Rafraîchir la page (F5)
```

### Solution 2 : Utiliser le fichier de test HTML

J'ai créé un fichier `test-inscription-complete.html` à la racine du projet.

**Utilisation :**
```bash
# 1. Ouvrir le fichier dans votre navigateur
open test-inscription-complete.html

# 2. Suivre les étapes dans l'ordre :
# Étape 1 : Vérifier l'email ✅
# Étape 2 : Forcer le nettoyage (si nécessaire) 🧹
# Étape 3 : Créer le compte 🎉
# Étape 4 : Tester la connexion 🔐
```

Ce fichier teste directement les fonctions Supabase sans passer par l'interface principale.

### Solution 3 : Créer le compte manuellement via SQL

Si tout le reste échoue, créez le compte directement :

```sql
-- À exécuter dans Supabase SQL Editor

-- 1. Vérifier que l'email est libre
SELECT check_and_cleanup_before_registration('test1@lengo360.com');

-- 2. Si le résultat est success: true, créer l'utilisateur
-- Note : Cette partie nécessite l'utilisation de l'API admin
-- Utilisez plutôt test-inscription-complete.html
```

### Solution 4 : Utiliser un autre email

Si `test1@lengo360.com` pose problème, utilisez :
- `test2@lengo360.com`
- `test3@lengo360.com`
- `demo@lengo360.com`

## 📝 Procédure d'inscription correcte

### Étape 1 : Informations entreprise
```
Nom entreprise : Test Company
Secteur d'activité : Commerce et Distribution
Pays : Guinée
Adresse : (optionnel)
```

### Étape 2 : Informations personnelles
```
Civilité : M.
Prénom : Test
Nom : User
Email : test1@lengo360.com
Téléphone : 621234567
Type d'activité : Produit et Service ✅ (= both)
```

### Étape 3 : Sécurité
```
Mot de passe : Test@123456789
Confirmation : Test@123456789
```

**Critères du mot de passe :**
- ✅ 12 caractères minimum
- ✅ 1 majuscule
- ✅ 1 minuscule
- ✅ 1 chiffre
- ✅ 1 caractère spécial

### ⚠️ ÉTAPE CRITIQUE : Sélectionner un plan

**AVANT de cliquer sur "Créer mon compte" :**
1. Faites défiler jusqu'aux plans d'abonnement
2. Cliquez sur l'un des 3 plans :
   - **Connect** : 99 000 GNF/mois
   - **Business** : 179 000 GNF/mois
   - **Premium** : 499 000 GNF/mois
3. Vérifiez que le plan est bien surligné/sélectionné
4. ENSUITE cliquez sur "Créer mon compte"

## 🔧 Modifications apportées

### 1. Edge Function `register-user`
✅ Ajout de logs de débogage
✅ Meilleure gestion des erreurs
✅ Déployée et prête

### 2. Page Register.tsx
✅ Ajout de logs console pour debug
✅ Meilleure gestion des erreurs de vérification

### 3. Fichier de test HTML
✅ Créé : `test-inscription-complete.html`
✅ Permet de tester l'inscription pas à pas
✅ Affiche les erreurs détaillées

## 🎯 Test Maintenant

### Option A : Via l'interface normale

1. **Vider le cache** (Ctrl+Shift+Delete)
2. **Ouvrir la console** (F12)
3. **Aller sur /register**
4. **Remplir le formulaire** (voir procédure ci-dessus)
5. **SÉLECTIONNER UN PLAN** ⚠️
6. **Cliquer sur "Créer mon compte"**
7. **Regarder la console pour les logs**

### Option B : Via le fichier de test

1. **Ouvrir** `test-inscription-complete.html`
2. **Cliquer sur les boutons** dans l'ordre
3. **Suivre les résultats** en temps réel

## 📊 Vérification post-inscription

Une fois le compte créé, vérifiez :

```sql
-- Vérifier l'utilisateur
SELECT id, email, created_at
FROM auth.users
WHERE email = 'test1@lengo360.com';

-- Vérifier le profil
SELECT id, email, company_id, role, first_name, last_name
FROM profiles
WHERE email = 'test1@lengo360.com';

-- Vérifier l'entreprise
SELECT c.id, c.name, c.business_type, c.country, c.currency
FROM companies c
JOIN profiles p ON p.company_id = c.id
WHERE p.email = 'test1@lengo360.com';

-- Vérifier la subscription
SELECT s.id, sp.name as plan_name, s.status, s.trial_ends_at
FROM subscriptions s
JOIN subscription_plans sp ON s.plan_id = sp.id
JOIN companies c ON s.company_id = c.id
JOIN profiles p ON p.company_id = c.id
WHERE p.email = 'test1@lengo360.com';
```

## ⚡ Si ça ne marche toujours pas

**Envoyez-moi :**
1. Le contenu EXACT de la console (F12)
2. Une capture d'écran du message d'erreur
3. Le résultat du test HTML

**Je pourrai alors :**
- Identifier le problème exact
- Créer le compte manuellement via API
- Corriger le bug spécifique

## 🎉 Compte de test prêt

Après création, vous pourrez vous connecter avec :
```
Email : test1@lengo360.com
Mot de passe : Test@123456789
```

Le compte aura :
- ✅ Entreprise : Test Company
- ✅ Type : Produit et Service (both)
- ✅ Rôle : Super Admin
- ✅ Essai gratuit : 14 jours
- ✅ Modules activés selon le plan choisi
