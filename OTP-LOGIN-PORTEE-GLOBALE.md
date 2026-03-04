# OTP Login - Portée Globale sur toutes les entreprises

## Résumé

L'option **"OTP à la connexion (Email)"** activée depuis le portail admin est un paramètre **GLOBAL** qui s'applique à **TOUTES les entreprises abonnées** à la plateforme Lengo360.

## Comment ça marche

### Architecture du système

```
┌─────────────────────────────────────────────┐
│       PORTAIL ADMIN (Portal Settings)        │
│                                              │
│  ☑️ OTP à la connexion (Email)              │
│     [Activé/Désactivé]                       │
└──────────────────┬───────────────────────────┘
                   │
                   │ Paramètre stocké dans
                   │ platform_settings.require_otp_login
                   │
        ┌──────────▼─────────────┐
        │  Toutes les connexions  │
        │  chargent ce paramètre  │
        └──────────┬──────────────┘
                   │
     ┌─────────────┴─────────────┐
     │                           │
     ▼                           ▼
┌─────────────┐         ┌─────────────┐
│ Entreprise A │         │ Entreprise B │
│ + Tous ses   │   ...   │ + Tous ses   │
│   utilisateurs│         │   utilisateurs│
└─────────────┘         └─────────────┘
```

### Flux de connexion avec OTP activé

1. **Utilisateur se connecte** (n'importe quelle entreprise)
2. **Vérification email/mot de passe**
3. **Vérification 2FA** (si l'utilisateur l'a activée)
4. **Vérification OTP** (si `require_otp_login = true`)
   - Modal s'affiche
   - Email envoyé avec code à 6 chiffres
   - Utilisateur entre le code
   - Validation du code
5. **Accès accordé**

## Où activer/désactiver

### Emplacement 1 : Paramètres de la plateforme > Général > Settings

```
┌────────────────────────────────────────────────┐
│  Paramètres de sécurité                        │
├────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────┐ │
│  │ 🛡️ OTP à la connexion (Email)           │ │
│  │    [Sécurité renforcée]                  │ │
│  │                                          │ │
│  │ Exige un code de vérification envoyé    │ │
│  │ par email à chaque connexion             │ │
│  │                                          │ │
│  │ 🛡️ Protection maximale contre les       │ │
│  │    accès non autorisés                   │ │
│  └──────────────────────────────────────────┘ │
│                                                │
│  ⚠️ Paramètre global de la plateforme          │
│  Quand activé, l'OTP sera requis pour tous    │
│  les utilisateurs de toutes les entreprises   │
│  abonnées à chaque connexion.                  │
└────────────────────────────────────────────────┘
```

### Emplacement 2 : Paramètres de la plateforme > Communication > Security

Même interface, même fonctionnalité, juste un emplacement alternatif.

## Points importants

### ✅ Avantages

- **Sécurité maximale** pour toute la plateforme
- **Gestion centralisée** : un seul bouton pour toute la plateforme
- **Application immédiate** : effet dès la prochaine connexion
- **Aucune configuration par entreprise** : tout est automatique
- **Traçabilité** : chaque connexion nécessite un code unique

### ⚠️ Attention

- **Impact sur toutes les entreprises sans exception**
- **Impossible d'exempter une entreprise spécifique**
- **Nécessite un système email fonctionnel**
- **Les utilisateurs doivent avoir accès à leur email**
- **Augmente légèrement le temps de connexion**

### ❌ Ne PAS activer si

- Le système d'envoi d'emails n'est pas configuré
- Les emails risquent d'être marqués comme spam
- Vous n'avez pas informé vos clients
- Vous n'avez pas de support disponible
- Vous êtes en période de forte utilisation (éviter les perturbations)

## Scénarios d'utilisation

### Scénario 1 : Activation planifiée

1. **Jour J-7** : Test complet du système email
2. **Jour J-5** : Annonce aux entreprises clientes
3. **Jour J-3** : Rappel avec guide utilisateur
4. **Jour J** : Activation pendant une période creuse
5. **Jour J+1** : Surveillance et support renforcé

### Scénario 2 : Activation d'urgence (après incident de sécurité)

1. **Immédiatement** : Activer l'OTP
2. **Dans l'heure** : Informer toutes les entreprises
3. **Jour J+1** : Communication détaillée sur l'incident
4. **Jour J+7** : Bilan et ajustements

### Scénario 3 : Désactivation d'urgence

1. **Problème détecté** (email en panne, spam, bug)
2. **Désactivation immédiate** de l'OTP
3. **Communication aux entreprises**
4. **Résolution du problème**
5. **Tests approfondis**
6. **Réactivation avec nouvelle annonce**

## FAQ pour les administrateurs portail

### Q : Une entreprise peut-elle être exemptée de l'OTP ?
**R :** Non. L'OTP est un paramètre global qui s'applique à toutes les entreprises sans exception.

### Q : Les utilisateurs peuvent-ils désactiver l'OTP individuellement ?
**R :** Non. Si l'OTP est activé au niveau plateforme, il est obligatoire pour tous.

### Q : Quelle est la différence entre OTP et 2FA ?
**R :**
- **2FA** : Configuration optionnelle par utilisateur, pour son propre compte
- **OTP Login** : Obligatoire pour tous quand activé, imposé au niveau plateforme

### Q : Que se passe-t-il si un utilisateur ne reçoit pas le code ?
**R :**
- Il peut cliquer sur "Renvoyer" pour obtenir un nouveau code
- Il peut vérifier ses spams
- Il doit contacter le support de son entreprise qui peut vous contacter
- En dernier recours, vous pouvez temporairement désactiver l'OTP

### Q : Les codes OTP expirent-ils ?
**R :** Oui, après 10 minutes. Un nouveau code peut être demandé.

### Q : Combien de tentatives sont autorisées ?
**R :** Les tentatives avec un code incorrect ne sont pas limitées, mais chaque code expire après 10 minutes.

### Q : L'OTP consomme-t-il des crédits email ?
**R :** Oui, chaque envoi de code OTP consomme un email de votre quota configuré (SMTP, AWS SES, ou Elastic Email).

### Q : Que faire si le serveur email tombe en panne ?
**R :** Désactivez immédiatement l'OTP dans le portail pour permettre aux utilisateurs de se connecter.

## Checklist avant activation

```
☐ Le système d'envoi d'emails est configuré et testé
☐ Les emails OTP ne sont pas bloqués comme spam
☐ Les entreprises clientes ont été informées (48h minimum)
☐ Un guide utilisateur a été distribué
☐ Le support est prêt et disponible
☐ Activation planifiée pendant une période creuse
☐ Plan de désactivation d'urgence prêt
☐ Surveillance renforcée prévue pour J+1 et J+2
```

## Support et monitoring

### Indicateurs à surveiller après activation

- **Taux de réception** : % d'emails OTP reçus
- **Taux de spam** : % d'emails OTP dans les spams
- **Temps moyen** : Délai de réception des codes
- **Tickets support** : Volume de demandes d'aide
- **Connexions échouées** : Utilisateurs bloqués par l'OTP

### Actions correctives

| Problème | Action |
|----------|--------|
| Emails en spam | Configurer SPF/DKIM/DMARC |
| Délai > 5 min | Vérifier serveur SMTP/API |
| Taux échec > 10% | Désactiver et analyser |
| Plaintes massives | Communication + support |

## Conclusion

L'OTP à la connexion est un outil puissant pour renforcer la sécurité de toute votre plateforme, mais il doit être activé avec précaution car il impacte **toutes les entreprises clientes** simultanément.

Une communication claire, des tests approfondis et un support disponible sont essentiels pour une activation réussie.
