# Guide de Sécurité Lengo360

Ce document décrit l'architecture de sécurité complète de Lengo360.

## Vue d'Ensemble

Lengo360 implémente une sécurité multi-couches comprenant :

1. **Authentification et Autorisation**
2. **Protection des Données**
3. **Sécurité Réseau**
4. **Surveillance et Audit**
5. **Conformité Réglementaire**

## 1. Authentification et Autorisation

### Authentification Multi-Facteurs (2FA)

#### TOTP (Time-Based One-Time Password)

Le système supporte l'authentification TOTP via :
- Google Authenticator
- Microsoft Authenticator
- Authy
- Autres applications TOTP compatibles

**Configuration :**
1. L'utilisateur active 2FA dans **Profil** → **Sécurité**
2. Un QR code est généré avec le secret TOTP
3. L'utilisateur scanne le QR code avec son application
4. Validation du code pour confirmer l'activation

**Codes de Secours :**
- 10 codes de secours générés lors de l'activation
- Utilisables une seule fois
- Téléchargeables et imprimables

#### SMS OTP (One-Time Password)

**Flux d'authentification :**
1. Utilisateur entre email/téléphone + mot de passe
2. Code OTP envoyé par SMS
3. Code valide pendant 10 minutes
4. Maximum 3 tentatives

**Providers SMS Supportés :**
- Lengo SMS API
- Twilio
- Vonage

### Row Level Security (RLS)

Toutes les tables Supabase utilisent RLS pour :
- Isolation des données par entreprise
- Contrôle d'accès basé sur les rôles
- Protection contre les accès non autorisés

**Exemple de politique RLS :**
```sql
CREATE POLICY "Users can view own company data"
  ON invoices FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles
      WHERE id = auth.uid()
    )
  );
```

### Gestion des Sessions

#### Détection de Sessions Dupliquées

Le système détecte et bloque les connexions simultanées :
- Empreinte digitale du navigateur (Canvas + Audio fingerprint)
- Adresse IP
- User Agent
- Résolution d'écran

**Comportement :**
- Session existante invalidée automatiquement
- Notification à l'utilisateur
- Log de sécurité créé

#### Expiration Automatique

- Session expire après 24h d'inactivité
- Refresh token valide 30 jours
- Déconnexion automatique sur inactivité prolongée

### Contrôle d'Accès Basé sur les Rôles (RBAC)

#### Rôles Prédéfinis

1. **Super Admin** : Accès complet à tout
2. **Admin** : Gestion de l'entreprise
3. **Manager** : Gestion d'équipe
4. **Employee** : Accès limité
5. **Guest** : Lecture seule

#### Permissions Granulaires

Chaque rôle a des permissions spécifiques par module :
- **Comptabilité** : view, create, edit, delete, validate
- **Facturation** : view, create, edit, delete, send
- **RH** : view, create, edit, delete, manage_payroll
- **CRM** : view, create, edit, delete, export
- **Projets** : view, create, edit, delete, assign

**Configuration :**
Gestion des rôles via **Paramètres** → **Utilisateurs & Rôles**

## 2. Protection des Données

### Chiffrement

#### En Transit
- **HTTPS/TLS 1.3** obligatoire
- **HSTS** (HTTP Strict Transport Security) activé
- Certificats SSL automatiquement renouvelés

#### Au Repos
- Base de données chiffrée (AES-256)
- Fichiers stockés chiffrés sur pCloud
- Mots de passe hashés avec bcrypt (cost: 10)

#### Chiffrement Applicatif

Les données sensibles sont chiffrées avant stockage :
```sql
-- Fonction de chiffrement
CREATE FUNCTION encrypt_sensitive_data(data text, key text)
RETURNS text AS $$
  SELECT encode(
    encrypt(data::bytea, key::bytea, 'aes'),
    'base64'
  );
$$ LANGUAGE SQL;

-- Fonction de déchiffrement
CREATE FUNCTION decrypt_sensitive_data(encrypted text, key text)
RETURNS text AS $$
  SELECT decrypt(
    decode(encrypted, 'base64'),
    key::bytea,
    'aes'
  )::text;
$$ LANGUAGE SQL;
```

### Secrets Management

**Variables d'environnement sécurisées :**
- Clés API jamais exposées côté client
- Rotation régulière des secrets
- Accès limité aux administrateurs

**Stockage des secrets :**
```sql
-- Table des secrets chiffrés
CREATE TABLE encrypted_secrets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id),
  service text NOT NULL,
  encrypted_value text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- RLS strict
ALTER TABLE encrypted_secrets ENABLE ROW LEVEL SECURITY;
```

### Protection Contre les Injections

#### SQL Injection
- Requêtes paramétrées uniquement
- Validation stricte des entrées
- Supabase RLS en double protection

#### XSS (Cross-Site Scripting)
- Sanitisation avec DOMPurify
- Content Security Policy (CSP) stricte
- Échappement automatique dans React

#### CSRF (Cross-Site Request Forgery)
- Tokens CSRF pour toutes les mutations
- SameSite cookies
- Validation de l'origine

## 3. Sécurité Réseau

### Content Security Policy (CSP)

Headers CSP configurés dans `.htaccess` :

```apache
Header set Content-Security-Policy "
  default-src 'self';
  script-src 'self' 'unsafe-inline' 'unsafe-eval'
    https://challenges.cloudflare.com
    https://static.cloudflareinsights.com
    https://www.googletagmanager.com
    https://www.google-analytics.com
    https://connect.facebook.net;
  style-src 'self' 'unsafe-inline'
    https://fonts.googleapis.com;
  font-src 'self'
    https://fonts.gstatic.com
    data:;
  img-src 'self' data: blob:
    https: http:;
  connect-src 'self'
    https://*.supabase.co
    wss://*.supabase.co;
  frame-src 'self'
    https://challenges.cloudflare.com;
  object-src 'none';
  base-uri 'self';
  form-action 'self';
  frame-ancestors 'self';
  upgrade-insecure-requests;
"
```

### CORS (Cross-Origin Resource Sharing)

Configuration stricte des origines autorisées :

```typescript
const corsHeaders = {
  'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
  'Access-Control-Max-Age': '86400'
};
```

### Rate Limiting

Protection contre les attaques par force brute :

```sql
-- Table de rate limiting
CREATE TABLE rate_limit_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address inet NOT NULL,
  endpoint text NOT NULL,
  attempts int DEFAULT 1,
  first_attempt timestamptz DEFAULT now(),
  last_attempt timestamptz DEFAULT now(),
  blocked_until timestamptz
);

-- Fonction de vérification
CREATE FUNCTION check_rate_limit(
  p_ip_address inet,
  p_endpoint text,
  p_max_attempts int,
  p_window_minutes int
) RETURNS boolean;
```

**Limites par défaut :**
- Connexion : 5 tentatives / 15 minutes
- API : 100 requêtes / minute
- Envoi email : 10 / heure
- SMS : 5 / heure

### Protection DDoS

- Cloudflare en frontal
- Rate limiting applicatif
- WAF (Web Application Firewall) rules
- Bot detection

### Cloudflare Turnstile

Protection CAPTCHA moderne et respectueuse de la vie privée :

**Pages protégées :**
- Connexion
- Inscription
- Formulaire de contact
- Réinitialisation mot de passe
- Paiements

**Configuration :**
```javascript
turnstile.render('#turnstile-container', {
  sitekey: 'SITE_KEY',
  callback: (token) => {
    // Vérification côté serveur
  },
  'error-callback': () => {
    // Gestion d'erreur
  }
});
```

## 4. Surveillance et Audit

### Logs de Sécurité

Tous les événements de sécurité sont loggés :

```sql
CREATE TABLE security_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id),
  user_id uuid REFERENCES profiles(id),
  event_type text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  ip_address inet,
  user_agent text,
  details jsonb,
  created_at timestamptz DEFAULT now()
);

-- Index pour recherche rapide
CREATE INDEX idx_security_logs_company ON security_audit_logs(company_id, created_at DESC);
CREATE INDEX idx_security_logs_severity ON security_audit_logs(severity, created_at DESC);
CREATE INDEX idx_security_logs_user ON security_audit_logs(user_id, created_at DESC);
```

**Événements trackés :**
- Connexions réussies/échouées
- Modifications de permissions
- Accès aux données sensibles
- Tentatives d'accès non autorisées
- Modifications de configuration sécurité
- Suppressions de données
- Exports de données

### Historique des Modifications

Toutes les modifications importantes sont tracées :

```sql
CREATE TABLE modification_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id),
  user_id uuid REFERENCES profiles(id),
  table_name text NOT NULL,
  record_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  old_values jsonb,
  new_values jsonb,
  changed_fields text[],
  ip_address inet,
  created_at timestamptz DEFAULT now()
);
```

### Alertes de Sécurité

Notifications automatiques pour :
- Connexions inhabituelles (nouveau device/IP)
- Multiples tentatives échouées
- Changement de mot de passe
- Activation/désactivation 2FA
- Modifications de permissions critiques

## 5. Scan Antivirus

### Providers Supportés

1. **ClamAV** (Open Source)
2. **Bitdefender**
3. **Wazuh**

### Configuration

Via **Portail Admin** → **Sécurité** → **Antivirus**

### Scan Automatique

Tous les fichiers uploadés sont scannés :
- Documents
- Images
- Factures
- Bulletins de paie
- Justificatifs

**Flux de scan :**
1. Upload fichier → Stockage temporaire
2. Scan antivirus via Edge Function
3. Si clean → Déplacement vers stockage final
4. Si infecté → Suppression + notification admin

## 6. Conformité Réglementaire

### RGPD (GDPR)

**Droits des utilisateurs :**
- Droit d'accès : Export complet des données
- Droit de rectification : Modification des données
- Droit à l'oubli : Suppression complète
- Droit à la portabilité : Export en format standard
- Droit d'opposition : Opt-out marketing

**Mise en œuvre :**
- Consentement explicite requis
- Données anonymisées après suppression
- Politique de rétention configurable
- DPO désigné

### PCI-DSS

**Protection des données de paiement :**
- Aucune donnée carte stockée
- Paiements via Lengo Pay (certifié PCI)
- Tokenisation des transactions
- Logs d'accès complets

### ISO 27001

**Conformité aux contrôles ISO :**
- Gestion des accès (A.9)
- Chiffrement (A.10)
- Sécurité opérationnelle (A.12)
- Sécurité communications (A.13)
- Conformité (A.18)

## 7. Sauvegarde et Récupération

### Sauvegardes Automatiques

- **Base de données** : Backup quotidien (rétention 30 jours)
- **Fichiers** : Backup incrémental (pCloud)
- **Configuration** : Versioning Git

### Plan de Reprise d'Activité (PRA)

**RTO** (Recovery Time Objective) : 4h
**RPO** (Recovery Point Objective) : 24h

**Procédure :**
1. Détection incident
2. Activation équipe technique
3. Restauration depuis backup
4. Validation intégrité
5. Reprise service

## 8. Bonnes Pratiques pour les Utilisateurs

### Mots de Passe

**Exigences :**
- Minimum 12 caractères
- Majuscules + minuscules
- Chiffres
- Caractères spéciaux
- Pas de mots du dictionnaire

**Recommandations :**
- Utiliser un gestionnaire de mots de passe
- Mot de passe unique par service
- Changement tous les 90 jours
- Ne jamais partager

### Sécurité du Compte

- Activer 2FA obligatoirement
- Vérifier régulièrement les sessions actives
- Déconnexion après utilisation
- Ne pas sauvegarder le mot de passe dans le navigateur
- Utiliser HTTPS uniquement

### Sensibilisation

**Formation utilisateurs :**
- Phishing : Comment reconnaître
- Social engineering : Vigilance
- Sécurité physique : Verrouiller l'écran
- Mises à jour : Toujours à jour

## 9. Incident Response

### Procédure en Cas d'Incident

1. **Détection** : Alertes automatiques ou signalement
2. **Analyse** : Évaluation impact et gravité
3. **Containment** : Isolation du problème
4. **Éradication** : Suppression de la menace
5. **Récupération** : Retour à la normale
6. **Post-mortem** : Analyse et amélioration

### Contact d'Urgence

- **Email** : security@lengo360.com
- **Téléphone** : +224 XXX XXX XXX (24/7)
- **Portail** : Ticket urgence via admin

## 10. Mises à Jour de Sécurité

### Patch Management

- Mises à jour de sécurité : Déployées sous 24h
- Mises à jour mineures : Hebdomadaires
- Mises à jour majeures : Mensuelles

### Change Log

Toutes les modifications sont documentées et communiquées.

## Support

Pour toute question de sécurité :
- Email : security@lengo360.com
- Documentation : docs.lengo360.com/security
- Rapport de vulnérabilité : security-report@lengo360.com

---

**Dernière mise à jour** : Février 2026
**Version** : 4.0
**Responsable Sécurité** : Équipe Lengo360 Security
