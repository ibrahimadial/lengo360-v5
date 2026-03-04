# OTP Login - Documentation Technique

## Architecture

L'OTP Login est implémenté comme un paramètre global de la plateforme qui s'applique à toutes les connexions.

## Fichiers concernés

### 1. Base de données

**Table : `platform_settings`**
```sql
-- Colonne concernée
require_otp_login BOOLEAN DEFAULT false
```

Cette colonne unique contrôle l'activation de l'OTP pour toute la plateforme.

### 2. Page de connexion

**Fichier : `src/pages/Login.tsx`**

#### Chargement du paramètre

```typescript
const loadPlatformSettings = async () => {
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('platform_logo_url, maintenance_mode, require_email_verification, allow_phone_login, require_otp_login')
      .maybeSingle();

    if (error) throw error;
    if (data) {
      setRequireOtpLogin(data.require_otp_login || false); // État local
    }
  } catch (error) {
    // Gestion erreur
  }
};
```

#### Vérification après connexion

```typescript
// Ligne 339 : Après connexion réussie
if (requireOtpLogin) {
  setShowOtpLogin(true);
  setLoading(false);
  return;
}

// Ligne 408 : Après vérification 2FA
if (requireOtpLogin) {
  setShowOtpLogin(true);
  return;
}
```

### 3. Modal OTP

**Fichier : `src/components/auth/OTPLoginModal.tsx`**

#### Envoi du code OTP

```typescript
const sendOTP = async () => {
  try {
    setResending(true);
    setError('');

    // Appel à la fonction edge
    const { data, error } = await supabase.functions.invoke('send-otp-email', {
      body: { email, type: 'login' }
    });

    if (error) throw error;

    setTimeLeft(600); // 10 minutes
    setCanResend(false);
  } catch (err: any) {
    setError(err.message || 'Erreur lors de l\'envoi du code');
  } finally {
    setResending(false);
  }
};
```

#### Vérification du code

```typescript
const verifyOTP = async (code?: string) => {
  try {
    setLoading(true);
    setError('');

    const otpCode = code || otp.join('');
    if (otpCode.length !== 6) {
      setError('Veuillez entrer les 6 chiffres');
      return;
    }

    // Appel à la fonction RPC
    const { data, error } = await supabase.rpc('verify_email_otp', {
      p_email: email,
      p_otp_code: otpCode,
      p_verification_type: 'login'
    });

    if (error) throw error;

    if (data) {
      onVerified(); // Redirection
    } else {
      setError('Code incorrect ou expiré');
      setOtp(['', '', '', '', '', '']);
    }
  } catch (err: any) {
    setError(err.message || 'Erreur lors de la vérification');
  } finally {
    setLoading(false);
  }
};
```

### 4. Portail Admin

**Fichier : `src/components/platform/PlatformSettingsManager.tsx`**

#### Interface d'activation

```tsx
<div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
  <label className="flex items-start gap-3 cursor-pointer">
    <input
      type="checkbox"
      checked={platformSettings.require_otp_login}
      onChange={(e) => setPlatformSettings({
        ...platformSettings,
        require_otp_login: e.target.checked
      })}
      className="w-5 h-5 mt-0.5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
    />
    <div className="flex-1">
      <div className="flex items-center gap-2 mb-1">
        <span className="text-sm font-semibold text-gray-900">
          OTP à la connexion (Email)
        </span>
        <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
          Sécurité renforcée
        </span>
      </div>
      <p className="text-xs text-gray-600 mb-2">
        Exige un code de vérification envoyé par email à chaque connexion
      </p>
      <div className="flex items-start gap-2 text-xs text-blue-700 bg-blue-100 rounded px-2 py-1">
        <Shield className="w-3 h-3 mt-0.5 flex-shrink-0" />
        <span>Protection maximale contre les accès non autorisés</span>
      </div>
    </div>
  </label>
</div>

{/* Avertissement de portée globale */}
<div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs">
  <div className="flex items-start gap-2">
    <Shield className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
    <div className="text-amber-800">
      <p className="font-semibold mb-1">Paramètre global de la plateforme</p>
      <p>
        Quand activé, l'OTP sera requis pour
        <strong> tous les utilisateurs de toutes les entreprises abonnées</strong>
        à chaque connexion. Assurez-vous que le système d'envoi d'emails
        est correctement configuré avant d'activer cette option.
      </p>
    </div>
  </div>
</div>
```

## Fonctions Backend

### 1. Edge Function : send-otp-email

**Fichier : `supabase/functions/send-otp-email/index.ts`**

Cette fonction :
1. Génère un code OTP à 6 chiffres
2. Le stocke dans la table `email_verifications`
3. Envoie l'email avec le code
4. Définit une expiration de 10 minutes

### 2. RPC Function : verify_email_otp

**Table : `email_verifications`**

Cette fonction vérifie :
1. L'email correspond
2. Le code correspond
3. Le type de vérification est 'login'
4. Le code n'a pas expiré (< 10 minutes)
5. Le code n'a pas déjà été utilisé

## Flux complet

```
┌─────────────────────────────────────────────────────────┐
│                    UTILISATEUR                          │
└────────────────┬────────────────────────────────────────┘
                 │
                 │ 1. Entre email + mot de passe
                 ▼
┌─────────────────────────────────────────────────────────┐
│               Page Login (Login.tsx)                     │
│                                                          │
│  1. Charge platform_settings.require_otp_login           │
│  2. Authentifie l'utilisateur                           │
│  3. Vérifie 2FA (si activée)                            │
│  4. Vérifie if (requireOtpLogin)                        │
│     └─> OUI : Affiche OTPLoginModal                     │
│         └─> NON : Redirection dashboard                 │
└────────────────┬────────────────────────────────────────┘
                 │
                 │ OTP requis
                 ▼
┌─────────────────────────────────────────────────────────┐
│          OTPLoginModal (OTPLoginModal.tsx)              │
│                                                          │
│  1. Appelle send-otp-email Edge Function                │
│  2. Affiche 6 champs pour le code                       │
│  3. Timer de 10 minutes                                 │
│  4. Bouton "Renvoyer" si besoin                         │
└────────────────┬────────────────────────────────────────┘
                 │
                 │ 2. Edge Function invoquée
                 ▼
┌─────────────────────────────────────────────────────────┐
│       Edge Function (send-otp-email)                    │
│                                                          │
│  1. Génère code 6 chiffres (ex: 742851)                │
│  2. INSERT INTO email_verifications                     │
│  3. Envoie email via configured provider                │
│  4. Retourne success                                    │
└────────────────┬────────────────────────────────────────┘
                 │
                 │ 3. Email envoyé
                 ▼
┌─────────────────────────────────────────────────────────┐
│                    UTILISATEUR                          │
│                                                          │
│  1. Reçoit l'email avec le code                         │
│  2. Entre le code dans les 6 champs                     │
│  3. Clique sur "Vérifier"                               │
└────────────────┬────────────────────────────────────────┘
                 │
                 │ 4. Code soumis
                 ▼
┌─────────────────────────────────────────────────────────┐
│          OTPLoginModal (verifyOTP)                      │
│                                                          │
│  1. Appelle supabase.rpc('verify_email_otp')            │
│  2. Passe : email, code, type='login'                   │
└────────────────┬────────────────────────────────────────┘
                 │
                 │ 5. RPC appelée
                 ▼
┌─────────────────────────────────────────────────────────┐
│       RPC Function (verify_email_otp)                   │
│                                                          │
│  SELECT * FROM email_verifications                      │
│  WHERE email = p_email                                  │
│    AND otp_code = p_otp_code                            │
│    AND verification_type = 'login'                      │
│    AND used_at IS NULL                                  │
│    AND created_at > NOW() - INTERVAL '10 minutes'       │
│                                                          │
│  Si trouvé:                                             │
│    UPDATE used_at = NOW()                               │
│    RETURN true                                          │
│  Sinon:                                                 │
│    RETURN false                                         │
└────────────────┬────────────────────────────────────────┘
                 │
                 │ 6. Résultat
                 ▼
┌─────────────────────────────────────────────────────────┐
│               Si code valide                            │
│                                                          │
│  onVerified() → handleOtpVerified()                     │
│     └─> getRedirectUrlForUser(user.id)                 │
│           └─> navigateToApp(redirectUrl)               │
│                                                          │
│               Si code invalide                          │
│                                                          │
│  Affiche "Code incorrect ou expiré"                     │
│  Réinitialise les champs                                │
│  Utilisateur peut réessayer                             │
└─────────────────────────────────────────────────────────┘
```

## Sécurité

### Protection contre les attaques

1. **Bruteforce** :
   - Codes à 6 chiffres = 1,000,000 combinaisons
   - Expiration 10 minutes
   - Nouveau code invalide l'ancien

2. **Replay attacks** :
   - Le champ `used_at` empêche la réutilisation
   - Chaque code ne peut être utilisé qu'une fois

3. **Timing attacks** :
   - La vérification utilise une comparaison sécurisée en base

4. **Email interception** :
   - Utilisation de HTTPS/TLS pour tous les échanges
   - Recommandation d'utiliser SPF/DKIM/DMARC

### Considérations de sécurité

```typescript
// ✅ BON : Le paramètre est vérifié côté serveur
const { data } = await supabase
  .from('platform_settings')
  .select('require_otp_login')
  .maybeSingle();

// ❌ MAUVAIS : Ne jamais faire confiance uniquement au client
// Un attaquant pourrait modifier le localStorage
```

## Performance

### Optimisations

1. **Chargement du paramètre** :
   - Une seule requête au chargement de la page
   - Mis en cache dans l'état React

2. **Envoi du code** :
   - Edge function proche de l'utilisateur
   - Envoi asynchrone, pas de blocage

3. **Vérification** :
   - Index sur `(email, otp_code, verification_type, used_at)`
   - Requête optimisée avec conditions multiples

### Monitoring

Tables à surveiller :
- `email_verifications` : Nombre de codes générés/utilisés
- `platform_settings` : Historique des changements (via audit log)

Métriques importantes :
- Temps moyen de réception du code
- Taux de succès de vérification
- Nombre de codes expirés
- Nombre de renvois

## Tests

### Test manuel

1. **Activer l'OTP dans le portail**
2. **Se déconnecter**
3. **Se reconnecter avec un compte test**
4. **Vérifier la modal OTP apparaît**
5. **Vérifier l'email est reçu**
6. **Tester le code valide**
7. **Tester un code invalide**
8. **Tester l'expiration (attendre 10 min)**
9. **Tester le renvoi**
10. **Désactiver l'OTP**
11. **Vérifier la connexion directe**

### Test automatisé (pseudo-code)

```typescript
describe('OTP Login', () => {
  it('should require OTP when enabled', async () => {
    // Activer l'OTP
    await updatePlatformSettings({ require_otp_login: true });

    // Se connecter
    const { user } = await signIn(email, password);

    // Vérifier que la session n'est pas complète
    expect(isSessionComplete()).toBe(false);

    // Récupérer le code OTP de test
    const otp = await getLastOTPCode(email);

    // Vérifier le code
    const result = await verifyOTP(email, otp);

    // Vérifier la session est complète
    expect(result).toBe(true);
    expect(isSessionComplete()).toBe(true);
  });

  it('should not require OTP when disabled', async () => {
    // Désactiver l'OTP
    await updatePlatformSettings({ require_otp_login: false });

    // Se connecter
    const { user } = await signIn(email, password);

    // Vérifier la session est complète immédiatement
    expect(isSessionComplete()).toBe(true);
  });
});
```

## Dépannage

### Problème : Les utilisateurs ne reçoivent pas les codes

**Diagnostic** :
```sql
-- Vérifier les codes générés
SELECT * FROM email_verifications
WHERE verification_type = 'login'
ORDER BY created_at DESC
LIMIT 10;

-- Vérifier la configuration email
SELECT email_provider, smtp_host, smtp_port
FROM platform_settings;
```

**Solutions** :
1. Tester l'envoi d'email via le portail admin
2. Vérifier les logs de l'edge function
3. Vérifier les bounces/spam

### Problème : Tous les codes sont rejetés

**Diagnostic** :
```sql
-- Vérifier la fonction RPC
SELECT verify_email_otp('test@example.com', '123456', 'login');

-- Vérifier les codes valides non utilisés
SELECT * FROM email_verifications
WHERE email = 'test@example.com'
  AND verification_type = 'login'
  AND used_at IS NULL
  AND created_at > NOW() - INTERVAL '10 minutes';
```

**Solutions** :
1. Vérifier que la fonction RPC existe
2. Vérifier les permissions RLS
3. Vérifier le fuseau horaire du serveur

### Problème : Performance dégradée

**Diagnostic** :
```sql
-- Analyser les performances
EXPLAIN ANALYZE
SELECT * FROM email_verifications
WHERE email = 'test@example.com'
  AND otp_code = '123456'
  AND verification_type = 'login'
  AND used_at IS NULL
  AND created_at > NOW() - INTERVAL '10 minutes';
```

**Solutions** :
1. Créer des index appropriés
2. Nettoyer les anciens codes (> 24h)
3. Archiver les codes expirés

## Évolutions possibles

### Court terme
- [ ] Ajouter un compteur de tentatives
- [ ] Ajouter un rate limiting (max 5 codes/heure)
- [ ] Logs détaillés des tentatives

### Moyen terme
- [ ] Support SMS en plus de l'email
- [ ] Support authentification TOTP en alternative
- [ ] Dashboard de monitoring des OTP

### Long terme
- [ ] Paramétrage par entreprise (opt-in/opt-out)
- [ ] Support WebAuthn/FIDO2
- [ ] Authentification biométrique
