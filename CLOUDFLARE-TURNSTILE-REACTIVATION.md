# Cloudflare Turnstile - Réactivation Complète

## État Actuel

**Cloudflare Turnstile est maintenant ACTIVÉ** sur tous les domaines de la plateforme LENGO 360.

Date : 16 février 2026
Action : Réactivation après correction des blocages Cloudflare

---

## Configuration Activée

### Paramètres de la Base de Données

```sql
turnstile_enabled: true
turnstile_strict_mode: true (mode strict activé - pas de bypass)
turnstile_smart_mode: false (mode permissif désactivé)
turnstile_timeout_seconds: 0 (pas de timeout de bypass)
turnstile_site_key: 0x4AAAAAACHNQnLrKhNx8HvB
turnstile_secret_key: 0x4AAAAAACHNQgTMcotMMys0qU6I7eu9AEQ
```

### Pages Protégées

Le widget Cloudflare Turnstile s'affiche automatiquement sur les pages suivantes :

1. `/login` - Connexion utilisateurs
2. `/register` - Inscription nouveaux utilisateurs
3. `/signup` - Page d'inscription alternative
4. `/forgot-password` - Récupération mot de passe
5. `/reset-password` - Réinitialisation mot de passe
6. `/portal-login` - Connexion administrateurs portail
7. `/contact` - Formulaire de contact
8. `/subscribe-newsletter` - Inscription newsletter

---

## Domaines Couverts

### 1. lengo360.com (Site Vitrine)
- **Fichier de config** : `.htaccess`
- **CSP Headers** : `_headers`, `index.html`
- **Protection** : Pages publiques (contact, newsletter)
- **Status** : ✅ ACTIF

### 2. app.lengo360.com (Application Utilisateur)
- **Fichier de config** : `.htaccess-app`
- **CSP Headers** : Headers identiques avec Cloudflare
- **Protection** : Login, Register, Forgot Password
- **Status** : ✅ ACTIF

### 3. portal.lengo360.com (Portail Admin)
- **Fichier de config** : `.htaccess-portal`
- **CSP Headers** : Headers identiques avec Cloudflare
- **Protection** : Portal Login
- **Status** : ✅ ACTIF

---

## Mode Strict (Activé)

Le **mode strict** est activé pour garantir une sécurité maximale :

### Fonctionnalités

1. **Vérification Obligatoire**
   - Aucun bypass automatique
   - L'utilisateur doit obligatoirement compléter le challenge
   - Protection maximale contre les bots

2. **Pas de Timeout**
   - Pas de déblocage automatique après un délai
   - L'utilisateur doit cliquer sur le widget Cloudflare
   - La vérification est requise pour continuer

3. **Bypass Uniquement en Développement**
   - Détection automatique de l'environnement local
   - Pas de vérification sur localhost
   - Pas de vérification sur les IDE en ligne
   - En production, vérification OBLIGATOIRE

4. **Cache de Vérification**
   - Vérification valide pendant 24 heures
   - Stockage dans sessionStorage
   - Pas de re-vérification inutile après validation réussie

---

## Vérification Backend

### Edge Functions Protégées

Les fonctions suivantes vérifient le token Turnstile côté serveur :

1. **register-user** - Inscription utilisateur
2. **secure-app-login** - Connexion sécurisée
3. **portal-admin-login** - Connexion admin
4. **reset-user-password** - Reset mot de passe
5. **send-contact-form** - Formulaire de contact
6. **subscribe-newsletter** - Inscription newsletter

### Fonction de Vérification

**Fichier** : `supabase/functions/_shared/turnstileVerification.ts`

**Processus** :
1. Récupère les paramètres de `platform_settings`
2. Vérifie si Turnstile est activé
3. Valide le token avec l'API Cloudflare
4. Applique le smart mode si configuré
5. Retourne le résultat de vérification

---

## Content Security Policy (CSP)

Tous les fichiers de configuration incluent les domaines Cloudflare nécessaires :

### Domaines Autorisés

```
Script Source (script-src):
- https://challenges.cloudflare.com
- https://static.cloudflareinsights.com

Connect Source (connect-src):
- https://challenges.cloudflare.com

Frame Source (frame-src):
- https://challenges.cloudflare.com
```

### Fichiers Configurés

1. `index.html` (ligne 45) - Meta tag CSP
2. `.htaccess` (ligne 43) - Apache headers
3. `.htaccess-app` (ligne 48) - App subdomain
4. `.htaccess-portal` (ligne 48) - Portal subdomain
5. `_headers` (ligne 2) - CDN headers
6. `public/_headers` (ligne 2) - Public CDN headers

---

## Test de Vérification

### 1. Test Frontend

Pour tester que Turnstile s'affiche correctement :

```bash
# Aller sur une page protégée
https://lengo360.com/login
https://app.lengo360.com/login
https://portal.lengo360.com/portal-login
```

**Résultat attendu** :
- Le widget Cloudflare Turnstile s'affiche
- Après validation (ou timeout en mode smart), l'utilisateur accède à la page
- Pas de re-vérification pendant 24h (sessionStorage)

### 2. Test Backend

Pour tester la vérification côté serveur :

```bash
# Test Edge Function
curl -X POST https://[SUPABASE_URL]/functions/v1/verify-turnstile \
  -H "Content-Type: application/json" \
  -d '{"token": "TURNSTILE_TOKEN_HERE"}'
```

**Résultat attendu** :
```json
{
  "success": true,
  "verified": true,
  "challenge_ts": "2026-02-16T...",
  "hostname": "lengo360.com"
}
```

### 3. Vérifier les Logs

Dans la console Supabase Edge Functions :

```
[TURNSTILE] Smart Mode: Token validé avec succès
[TURNSTILE] Désactivé dans platform_settings - accès autorisé
[TURNSTILE] Smart Mode: Token manquant - accès autorisé avec warning
```

---

## Désactiver Temporairement

Si besoin de désactiver Turnstile temporairement :

```sql
-- Désactiver pour tous les domaines
UPDATE platform_settings
SET turnstile_enabled = false;

-- Désactiver pour des pages spécifiques
UPDATE platform_settings
SET turnstile_protected_pages = ARRAY['/portal-login']::text[];
```

---

## Ajuster la Configuration

### Activer le Mode Tolérant (avec Timeout)

```sql
UPDATE platform_settings
SET
  turnstile_strict_mode = false, -- Désactiver le mode strict
  turnstile_timeout_seconds = 10; -- Déblocage après 10 secondes
```

### Revenir au Mode Strict (actuel)

```sql
UPDATE platform_settings
SET
  turnstile_strict_mode = true, -- Activer le mode strict
  turnstile_timeout_seconds = 0; -- Pas de timeout de bypass
```

### Ajouter/Retirer des Pages Protégées

```sql
UPDATE platform_settings
SET turnstile_protected_pages = ARRAY[
  '/login',
  '/register',
  '/portal-login',
  '/nouvelle-page'
]::text[];
```

---

## Surveillance et Métriques

### Dashboard Cloudflare

Accéder aux statistiques Turnstile :
1. Se connecter à Cloudflare Dashboard
2. Aller dans **Turnstile**
3. Sélectionner le site **lengo360.com**
4. Voir les métriques :
   - Nombre de vérifications
   - Taux de réussite
   - Bots bloqués
   - Performance

### Logs Supabase

Surveiller les logs dans :
- **Edge Functions** : Logs de vérification Turnstile
- **Database Logs** : Requêtes sur platform_settings
- **Auth Logs** : Tentatives de connexion

---

## Résolution de Problèmes

### Le Widget ne s'Affiche Pas

**Cause possible** : CSP bloque le script Cloudflare

**Solution** :
1. Vérifier la console du navigateur
2. Vérifier que `challenges.cloudflare.com` est dans la CSP
3. Vider le cache du navigateur
4. Tester en navigation privée

### Les Utilisateurs Sont Bloqués

**Cause possible** : Mode strict activé et widget ne s'affiche pas

**Solution temporaire** (activer mode tolérant) :
```sql
-- Désactiver temporairement le mode strict
UPDATE platform_settings
SET
  turnstile_strict_mode = false,
  turnstile_timeout_seconds = 10;
```

**Solution permanente** : Vérifier que les domaines Cloudflare sont bien autorisés dans la CSP

### Token Invalide Côté Serveur

**Cause possible** : Secret key incorrecte ou token expiré

**Solution** :
1. Vérifier la secret key dans platform_settings
2. Vérifier que l'horloge du serveur est synchronisée
3. Les tokens expirent après 5 minutes

---

## Sécurité

### Bonnes Pratiques

1. ✅ **Secret key sécurisée** : Stockée dans platform_settings
2. ✅ **Vérification backend** : Tous les endpoints critiques vérifient le token
3. ✅ **Smart mode** : Évite les blocages frustrants
4. ✅ **IP checking** : Cloudflare vérifie l'IP du client
5. ✅ **Token à usage unique** : Les tokens ne peuvent pas être réutilisés

### Points d'Attention

- Ne jamais exposer la secret key dans le code frontend
- Ne jamais désactiver la vérification backend
- Surveiller les logs pour détecter les attaques
- Ajuster le timeout selon l'expérience utilisateur

---

## Conclusion

**Cloudflare Turnstile est maintenant actif et opérationnel** sur tous les domaines LENGO 360.

### Résumé

| Élément | État |
|---------|------|
| Base de données | ✅ ACTIVÉ |
| Frontend React | ✅ ACTIF |
| Backend Vérification | ✅ ACTIF |
| CSP Headers | ✅ CONFIGURÉ |
| Mode Strict | ✅ ACTIVÉ |
| Tous Domaines | ✅ PROTÉGÉS |

### Prochaines Étapes

1. Surveiller les métriques dans Cloudflare Dashboard
2. Ajuster le timeout si nécessaire selon les retours utilisateurs
3. Ajouter d'autres pages à protéger si besoin
4. Maintenir les clés API à jour

---

**Documentation Cloudflare Turnstile** : https://developers.cloudflare.com/turnstile/
