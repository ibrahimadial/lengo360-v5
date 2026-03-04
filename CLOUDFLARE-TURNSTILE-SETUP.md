# Configuration Turnstile Cloudflare - Guide Complet

## Vue d'Ensemble

Turnstile est un système de protection contre les bots gratuit de Cloudflare, alternatif aux CAPTCHA.

**Objectif :** Protéger votre site contre les bots sans frustrer les utilisateurs.

---

## Étape 1 : Créer un Site Turnstile dans Cloudflare

### 1.1 Accéder à Turnstile

1. Connectez-vous à votre compte Cloudflare
2. Dans le menu de gauche, cliquez sur **"Turnstile"**
3. Si vous ne voyez pas "Turnstile", allez dans votre dashboard principal puis :
   - Cliquez sur votre domaine
   - Dans le menu, cherchez **"Turnstile"** (section Security)

### 1.2 Créer un Nouveau Site

1. Cliquez sur **"Add site"** ou **"Create"**
2. Remplissez le formulaire :

**Nom du site :**
```
Lengo360 - Production
```

**Domaines autorisés :**
```
lengo360.com
www.lengo360.com
*.lengo360.com
```

**Mode de Widget :**
- ✅ **Managed** (Recommandé)
  - Affiche un défi seulement si comportement suspect
  - Meilleure expérience utilisateur

- ⚠️ Non-Interactive
  - Invisible, vérifie en arrière-plan
  - Peut bloquer plus de vrais utilisateurs

- ⚠️ Invisible
  - Complètement invisible
  - Risque de faux positifs

**Choisissez : Managed**

### 1.3 Récupérer les Clés

Après création, Cloudflare vous affiche :

**Site Key (Clé publique) :**
```
0x4AAAAAABxxxxxxxxxxxxxxxxxxxxx
```
Cette clé est utilisée dans votre frontend (visible par tous).

**Secret Key (Clé secrète) :**
```
0x4AAAAAABxxxxxxxxxxxxxxxxxxxxx
```
Cette clé est utilisée dans votre backend (CONFIDENTIELLE).

**⚠️ IMPORTANT : Copiez ces deux clés immédiatement !**

---

## Étape 2 : Enregistrer les Clés dans la Base de Données

### 2.1 Via SQL (Recommandé)

```sql
-- Mettre à jour les clés Turnstile
UPDATE platform_settings
SET
  turnstile_site_key = '0x4AAAAAABxxxxxxxxxxxxxxxxxxxxx',  -- VOTRE Site Key
  turnstile_secret_key = '0x4AAAAAABxxxxxxxxxxxxxxxxxxxxx', -- VOTRE Secret Key
  turnstile_enabled = true,
  turnstile_smart_mode = true;  -- Garder actif pendant tests
```

### 2.2 Via le Portail Admin (Alternative)

1. Connectez-vous au Portail Admin
2. Allez dans **Paramètres de la Plateforme**
3. Section **Sécurité Cloudflare**
4. Remplissez :
   - Site Key : `0x4AAAAAABxxxxxxxxxxxxxxxxxxxxx`
   - Secret Key : `0x4AAAAAABxxxxxxxxxxxxxxxxxxxxx`
   - Turnstile Activé : ✅
   - Smart Mode : ✅ (temporaire)
5. Cliquez sur **Enregistrer**

---

## Étape 3 : Vérifier la Configuration

### 3.1 Vérifier en Base de Données

```sql
SELECT
  turnstile_enabled,
  turnstile_smart_mode,
  CASE
    WHEN turnstile_site_key IS NOT NULL AND turnstile_site_key != '' THEN 'Configuré ✅'
    ELSE 'Manquant ❌'
  END as site_key_status,
  CASE
    WHEN turnstile_secret_key IS NOT NULL AND turnstile_secret_key != '' THEN 'Configuré ✅'
    ELSE 'Manquant ❌'
  END as secret_key_status
FROM platform_settings;
```

**Résultat attendu :**
```
turnstile_enabled: true
turnstile_smart_mode: true
site_key_status: Configuré ✅
secret_key_status: Configuré ✅
```

---

## Étape 4 : Configurer le Frontend

### 4.1 Vérifier que le Composant Existe

Le composant `CloudflareTurnstile` doit exister dans :
```
src/components/security/CloudflareTurnstile.tsx
```

### 4.2 Ajouter Turnstile aux Pages de Connexion

**Login.tsx :**

```typescript
import { CloudflareTurnstile } from '@/components/security/CloudflareTurnstile';

// Dans votre formulaire, avant le bouton de connexion
<CloudflareTurnstile
  onVerify={(token) => {
    sessionStorage.setItem('turnstile_token', token);
  }}
/>

// Dans la fonction de connexion
const turnstileToken = sessionStorage.getItem('turnstile_token');

const response = await fetch(`${supabaseUrl}/functions/v1/secure-app-login`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${supabaseKey}`
  },
  body: JSON.stringify({
    email,
    password,
    turnstileToken  // ← Ajouter le token
  })
});
```

**Register.tsx :**

Même logique pour l'inscription :

```typescript
<CloudflareTurnstile
  onVerify={(token) => {
    sessionStorage.setItem('turnstile_token', token);
  }}
/>

// Dans la fonction d'inscription
const turnstileToken = sessionStorage.getItem('turnstile_token');

body: JSON.stringify({
  email,
  password,
  phone,
  companyName,
  country,
  turnstileToken  // ← Ajouter le token
})
```

**PortalLogin.tsx :**

Pour le portail admin :

```typescript
<CloudflareTurnstile
  onVerify={(token) => {
    sessionStorage.setItem('turnstile_token', token);
  }}
/>

// Dans la fonction de connexion
const turnstileToken = sessionStorage.getItem('turnstile_token');

body: JSON.stringify({
  username,
  password,
  turnstileToken  // ← Ajouter le token
})
```

**ForgotPassword.tsx :**

Pour la réinitialisation de mot de passe :

```typescript
<CloudflareTurnstile
  onVerify={(token) => {
    sessionStorage.setItem('turnstile_token', token);
  }}
/>
```

---

## Étape 5 : Tester la Configuration

### 5.1 Test avec Smart Mode Actif

1. Allez sur votre site
2. Essayez de vous connecter
3. **Résultat attendu :**
   - Le widget Turnstile apparaît
   - Connexion réussie (même si le token n'est pas envoyé)
   - Logs dans la console : `[TURNSTILE] Smart Mode: ...`

### 5.2 Vérifier les Logs Backend

```bash
# Si vous avez accès aux logs Supabase
supabase functions logs secure-app-login --tail
```

**Logs attendus (avec Smart Mode) :**
```
[TURNSTILE] Smart Mode actif
[TURNSTILE] Token manquant - accès autorisé avec warning
```

### 5.3 Test Complet (Frontend Configuré)

Une fois le frontend configuré :

1. Rechargez la page de connexion
2. Le widget Turnstile apparaît
3. Connectez-vous
4. **Logs attendus :**
```
[TURNSTILE] Token reçu
[TURNSTILE] Verifying token...
[TURNSTILE] OK - Challenge passé
```

---

## Étape 6 : Désactiver Smart Mode (Production)

Une fois que tout fonctionne :

```sql
-- Désactiver Smart Mode pour activer la protection complète
UPDATE platform_settings
SET turnstile_smart_mode = false;
```

**Résultat :**
- ✅ Protection complète active
- ✅ Blocage des connexions sans token valide
- ✅ Score de sécurité : 8/10

---

## Configuration Avancée

### Option 1 : Turnstile sur Pages Spécifiques

Vous pouvez configurer les pages protégées dans `platform_settings` :

```sql
UPDATE platform_settings
SET turnstile_protected_pages = ARRAY[
  '/login',
  '/register',
  '/portal-login',
  '/reset-password'
]::TEXT[];
```

### Option 2 : Mode Invisible

Si vous voulez Turnstile invisible :

1. Dans Cloudflare, modifiez le site
2. Changez le mode en **"Invisible"**
3. Mettez à jour `turnstile_invisible_mode = true` dans la base

---

## Dépannage

### Problème 1 : Widget ne s'affiche pas

**Vérifications :**

1. Site Key correcte dans la base ?
```sql
SELECT turnstile_site_key FROM platform_settings;
```

2. Script Cloudflare chargé ?
```html
<!-- Doit être présent dans index.html -->
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
```

3. Domaine autorisé dans Cloudflare ?
   - Allez dans Cloudflare Turnstile
   - Vérifiez les domaines autorisés

---

### Problème 2 : "Invalid site key"

**Solution :**

1. Vérifiez que vous avez copié la bonne clé
2. Site Key commence par `0x4AAAAAAB...`
3. Pas d'espaces avant/après la clé
4. Domaine du site correspond à celui configuré dans Cloudflare

```sql
-- Vérifier et corriger
UPDATE platform_settings
SET turnstile_site_key = TRIM(turnstile_site_key);
```

---

### Problème 3 : Backend rejette le token

**Vérifications :**

1. Secret Key correcte ?
```sql
SELECT LENGTH(turnstile_secret_key) FROM platform_settings;
-- Doit retourner environ 40-50 caractères
```

2. Edge functions redéployées ?
   - `secure-app-login`
   - `register-user`
   - `portal-admin-login`
   - `reset-user-password`

3. Logs backend :
```bash
supabase functions logs secure-app-login
```

**Erreur commune :**
```
Error: Invalid secret key
```

**Solution :**
```sql
-- Vérifier la secret key
SELECT
  CASE
    WHEN turnstile_secret_key LIKE '0x4AAAAAAB%' THEN 'Valide ✅'
    ELSE 'Invalide ❌'
  END as secret_key_format
FROM platform_settings;
```

---

### Problème 4 : "Token has already been validated"

**Cause :** Le même token est utilisé plusieurs fois.

**Solution :**

1. Générer un nouveau token après chaque tentative
2. Effacer le token après utilisation :

```typescript
// Après connexion réussie
sessionStorage.removeItem('turnstile_token');
```

---

## Monitoring et Analytics

### Dashboard Cloudflare

1. Allez dans **Cloudflare > Turnstile**
2. Sélectionnez votre site
3. Consultez les statistiques :
   - Nombre de challenges
   - Taux de réussite
   - Bots détectés

### Logs d'Utilisation

```sql
-- Créer une table de logs (optionnel)
CREATE TABLE IF NOT EXISTS turnstile_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  page TEXT,
  success BOOLEAN,
  challenge_ts TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## Checklist Complète

### Configuration Cloudflare
- [ ] Compte Cloudflare créé
- [ ] Site Turnstile créé
- [ ] Mode "Managed" sélectionné
- [ ] Domaines autorisés configurés
- [ ] Site Key copiée
- [ ] Secret Key copiée

### Configuration Base de Données
- [ ] Site Key enregistrée dans `platform_settings`
- [ ] Secret Key enregistrée dans `platform_settings`
- [ ] `turnstile_enabled = true`
- [ ] `turnstile_smart_mode = true` (temporaire)

### Configuration Frontend
- [ ] Composant `CloudflareTurnstile` créé
- [ ] Ajouté dans `Login.tsx`
- [ ] Ajouté dans `Register.tsx`
- [ ] Ajouté dans `PortalLogin.tsx`
- [ ] Ajouté dans `ForgotPassword.tsx`
- [ ] Token envoyé au backend

### Configuration Backend
- [ ] Edge functions redéployées
- [ ] Vérification Turnstile active
- [ ] Smart Mode temporairement actif

### Tests
- [ ] Widget s'affiche
- [ ] Connexion fonctionne
- [ ] Token reçu dans backend
- [ ] Logs sans erreur
- [ ] Bots bloqués

### Production
- [ ] Smart Mode désactivé
- [ ] Protection complète active
- [ ] Monitoring configuré

---

## Ressources Utiles

**Documentation Cloudflare Turnstile :**
https://developers.cloudflare.com/turnstile/

**API Reference :**
https://developers.cloudflare.com/turnstile/get-started/server-side-validation/

**Widget Documentation :**
https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/

**Best Practices :**
https://developers.cloudflare.com/turnstile/best-practices/

---

## Support

En cas de problème :

1. Vérifiez les logs Cloudflare
2. Vérifiez les logs Supabase
3. Consultez ce guide
4. Contactez le support Cloudflare si nécessaire

**Score de sécurité final avec Turnstile : 8/10** ✅
