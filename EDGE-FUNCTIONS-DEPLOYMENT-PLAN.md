# Plan de Déploiement des Edge Functions

## Statut Actuel

- ✅ **2 fonctions migrées ET déployées** avec le nouveau système
- ⚠️ **55+ fonctions à déployer** (certaines nécessitent une migration)

## Stratégie

### Phase 1: Déploiement SANS Migration (Prioritaire)

Déployer toutes les fonctions existantes pour s'assurer qu'elles sont disponibles.
**Ces fonctions continuent de fonctionner avec l'ancien système.**

### Phase 2: Migration Progressive (Après Phase 1)

Migrer les fonctions une par une vers le nouveau système de gestion d'erreurs,
en commençant par les plus critiques.

---

## Phase 1: Fonctions à Déployer Immédiatement

### Priorité CRITIQUE (Usage Quotidien)

**Authentification** (5)
- `secure-app-login` - Login sécurisé app
- `reset-user-password` - Réinitialisation mot de passe
- `admin-reset-password` - Reset admin
- `verify-mfa-code` - Vérification 2FA
- `setup-totp-mfa` - Configuration 2FA

**Communication** (6)
- `send-otp-email` - Envoi OTP email
- `send-lengo-sms` - Envoi SMS
- `send-quick-sms` - SMS rapide
- `send-invoice-sms` - SMS factures
- `send-whatsapp-message` - WhatsApp

**Paiements** (5)
- `lengo-pay-payment` - Paiement Lengo Pay
- `lengo-pay-webhook` - Webhook paiements
- `check-payment-status` - Statut paiement
- `subscription-payment` - Paiement abonnement
- `generate-payment-link` - Lien paiement

### Priorité HAUTE (Fonctionnalités Importantes)

**Portail Admin** (8)
- `portal-admin-login` - Login portail
- `portal-admin-secure-login` - Login sécurisé
- `portal-admin-stats` - Statistiques
- `portal-admin-companies` - Gestion entreprises
- `portal-admin-subscriptions` - Abonnements
- `portal-admin-tickets` - Support tickets
- `portal-admin-network-packs` - Packs réseau
- `portal-admin-blog` - Blog

**IA & Assistance** (2)
- `yiri-ai-chat` - Chat IA
- `extract-receipt-data` - Extraction reçus

**Utilisateurs** (2)
- `create-app-user` - Création utilisateur
- `delete-app-user` - Suppression utilisateur

### Priorité MOYENNE (Fonctionnalités Standard)

**Documents** (4)
- `generate-order-link` - Lien commande
- `purchase-document` - Achat document
- `check-document-payment-status` - Statut paiement doc
- `document-payment-callback` - Callback paiement

**Storage pCloud** (4)
- `upload-to-pcloud` - Upload
- `download-from-pcloud` - Téléchargement
- `delete-from-pcloud` - Suppression
- `list-pcloud-files` - Liste fichiers

**Wallet** (2)
- `generate-apple-wallet-pass` - Apple Wallet
- `generate-google-wallet-pass` - Google Wallet

**Communication Plateforme** (3)
- `send-platform-sms` - SMS plateforme
- `send-platform-quick-sms` - SMS rapide plateforme
- `send-platform-campaign` - Campagne email

### Priorité BASSE (Utilitaires)

**Utilitaires** (7)
- `convert-currency` - Conversion devise
- `detect-visitor-location` - Détection localisation
- `verify-turnstile` - Vérification Turnstile
- `shorten-url` - Raccourcir URL
- `generate-sitemap` - Génération sitemap
- `archive-old-posts` - Archivage posts
- `subscribe-newsletter` - Newsletter

**Sécurité** (2)
- `scan-file-antivirus` - Scan antivirus
- `activate-user-account` - Activation compte

**Tests** (2)
- `test-lengo-pay` - Test Lengo Pay
- `test-lengo-api` - Test API

**Autres** (4)
- `send-invoice-reminder` - Rappel facture
- `send-test-email` - Test email
- `send-subscription-expiry-reminders` - Rappels expiration
- `portal-send-test-email` - Test email portail
- `portal-admin-stats-secure` - Stats sécurisées
- `portal-admin-subscription-plans` - Plans abonnement
- `portal-admin-modules` - Modules
- `portal-admin-integration-requests` - Demandes intégration
- `network-pack-payment` - Paiement pack réseau
- `pay-invoice-public` - Paiement facture publique
- `simulate-payment-success` - Simulation paiement

---

## Phase 2: Migration vers Nouveau Système (Après Déploiement)

### Ordre de Migration Recommandé

1. **Authentification** (impact UX majeur)
   - `secure-app-login`
   - `reset-user-password`
   - `admin-reset-password`

2. **Paiements** (impact business critical)
   - `lengo-pay-payment`
   - `lengo-pay-webhook`
   - `subscription-payment`

3. **Communication** (volume élevé)
   - `send-otp-email`
   - `send-lengo-sms`
   - `send-quick-sms`

4. **Portail Admin** (interface admin)
   - `portal-admin-login`
   - `portal-admin-stats`
   - `portal-admin-companies`

5. **Reste** (par ordre de priorité)

---

## Commandes de Déploiement

### Option 1: Déploiement Individuel (Recommandé pour Production)

```bash
# Authentification
supabase functions deploy secure-app-login
supabase functions deploy reset-user-password --no-verify-jwt
supabase functions deploy admin-reset-password

# Paiements
supabase functions deploy lengo-pay-payment --no-verify-jwt
supabase functions deploy lengo-pay-webhook --no-verify-jwt
supabase functions deploy check-payment-status

# Communication
supabase functions deploy send-otp-email --no-verify-jwt
supabase functions deploy send-lengo-sms
supabase functions deploy send-quick-sms

# Portail Admin
supabase functions deploy portal-admin-login --no-verify-jwt
supabase functions deploy portal-admin-stats
supabase functions deploy portal-admin-companies

# etc...
```

### Option 2: Déploiement en Masse (Non Recommandé)

```bash
# Déployer TOUTES les fonctions d'un coup (RISQUÉ)
./migrate-all-edge-functions.sh
```

---

## Checklist de Migration (Pour Phase 2)

Pour chaque fonction à migrer:

- [ ] Lire le code source actuel
- [ ] Identifier les points de retour d'erreur (status 400, 403, 500, etc.)
- [ ] Importer `errorHandler.ts`
- [ ] Remplacer les `throw` et `return Response(..., status: 4xx/5xx)` par `createErrorResponse()`
- [ ] Remplacer les retours de succès par `createSuccessResponse()`
- [ ] Tester localement
- [ ] Déployer
- [ ] Tester en production
- [ ] Documenter les changements

---

## Recommandation Immédiate

**Action 1:** Déployer toutes les fonctions dans leur état actuel
**Action 2:** Migrer progressivement les fonctions critiques
**Action 3:** Documenter chaque migration

**Raison:**
- Ne pas casser le système existant
- Migration progressive = moins de risques
- Monitoring facile des changements
