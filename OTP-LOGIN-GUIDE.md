# Guide d'activation de l'OTP à la connexion

## Vue d'ensemble

L'OTP (One-Time Password) à la connexion est une couche de sécurité supplémentaire qui exige que tous les utilisateurs entrent un code de vérification à 6 chiffres envoyé par email à chaque connexion.

⚠️ **IMPORTANT : Ce paramètre est GLOBAL**

Quand activé dans le portail admin, l'OTP à la connexion s'applique automatiquement à **TOUTES les entreprises abonnées** et **TOUS leurs utilisateurs** sans exception. Il s'agit d'un paramètre au niveau de la plateforme, pas au niveau d'une entreprise individuelle.

## Avantages

- **Sécurité renforcée** : Protection contre les accès non autorisés même si le mot de passe est compromis
- **Validation email** : S'assure que l'utilisateur a accès à son adresse email
- **Traçabilité** : Chaque tentative de connexion nécessite un code unique
- **Conformité** : Répond aux exigences de sécurité strictes

## Comment activer l'OTP à la connexion

### Depuis le Portail Admin

1. Connectez-vous au portail admin avec vos identifiants
2. Accédez à **Paramètres de la plateforme**
3. Vous avez deux options pour activer l'OTP :

#### Option A : Onglet Général
- Cliquez sur l'onglet **Général**
- Restez sur le sous-onglet **Settings** (par défaut)
- Descendez jusqu'à la section "Paramètres de sécurité"
- Cochez la case **"OTP à la connexion (Email)"**
- Cliquez sur **Enregistrer les paramètres**

#### Option B : Onglet Communication
- Cliquez sur l'onglet **Communication**
- Sélectionnez le sous-onglet **Security**
- Cochez la case **"OTP à la connexion (Email)"**
- Cliquez sur **Enregistrer les paramètres**

## Impact sur les entreprises

### Toutes les entreprises sont concernées

Quand l'OTP est activé depuis le portail admin :

✅ **Entreprises avec abonnement actif** :
- Tous leurs utilisateurs devront utiliser l'OTP
- Aucune configuration supplémentaire requise
- Application immédiate à la prochaine connexion

✅ **Entreprises en période d'essai** :
- Mêmes règles que les entreprises payantes
- L'OTP s'applique également

✅ **Nouvelles entreprises** :
- L'OTP est automatiquement activé
- Dès leur première connexion

### Communication recommandée

Il est fortement recommandé de :
1. **Prévenir toutes les entreprises clientes 48h à l'avance minimum**
2. **Envoyer un email explicatif avec un guide utilisateur**
3. **Informer du jour et de l'heure d'activation**
4. **Fournir les contacts du support technique**
5. **Prévoir une période de transition avec support renforcé**

### Exemple de message aux entreprises

```
Cher client,

Dans le cadre du renforcement de la sécurité de notre plateforme,
nous activerons l'authentification OTP par email le [DATE] à [HEURE].

À partir de cette date, tous vos utilisateurs devront entrer un code
de vérification à 6 chiffres envoyé par email à chaque connexion.

Cette mesure renforce considérablement la sécurité de vos données.

Pour toute question, contactez notre support : [CONTACT]

Cordialement,
L'équipe Lengo360
```

## Fonctionnement pour les utilisateurs

### Flux de connexion avec OTP activé

1. **Identifiants** : L'utilisateur entre son email/téléphone et mot de passe
2. **2FA (si activé)** : Vérification 2FA si configurée
3. **Code OTP** : Une modal s'affiche demandant le code à 6 chiffres
4. **Email envoyé** : Un code est automatiquement envoyé à l'adresse email de l'utilisateur
5. **Validation** : L'utilisateur entre le code reçu par email
6. **Connexion** : Accès accordé après validation du code

### Caractéristiques du code OTP

- **Durée de validité** : 10 minutes
- **Format** : 6 chiffres numériques
- **Renvoi** : Possibilité de renvoyer un nouveau code
- **Copier-coller** : Support du copier-coller automatique depuis l'email

## Important à savoir

### Avant d'activer

⚠️ **PORTÉE GLOBALE : Toutes les entreprises seront affectées**

Ce paramètre impacte **toutes les entreprises clientes** de votre plateforme. Une fois activé :
- Tous les utilisateurs de toutes les entreprises devront utiliser l'OTP
- Aucune entreprise ne peut être exemptée individuellement
- L'impact est immédiat pour toutes les nouvelles connexions

⚠️ **Assurez-vous que :**
- Le système d'envoi d'emails est correctement configuré **ET testé**
- Les emails de la plateforme ne sont pas bloqués comme spam
- **TOUTES les entreprises clientes** sont informées de ce changement à l'avance
- Un canal de support est disponible 24/7 pour les problèmes d'accès
- Vous avez un plan de communication pour informer vos clients
- Vous avez testé le système avec plusieurs entreprises différentes

### Configuration email requise

L'OTP nécessite une configuration email fonctionnelle :
- SMTP configuré ou
- AWS SES configuré ou
- Elastic Email configuré

Vérifiez dans **Communication > Email** que les paramètres email sont corrects et testés.

### Tests recommandés

Avant d'activer pour tous :
1. Testez avec un compte admin
2. Vérifiez la réception des emails OTP
3. Testez le renvoi de code
4. Vérifiez l'expiration (10 minutes)
5. Testez l'annulation et la reconnexion

## Résolution de problèmes

### Les utilisateurs ne reçoivent pas le code

1. Vérifier la configuration SMTP dans **Communication > Email**
2. Tester l'envoi d'email avec le bouton "Tester"
3. Vérifier les dossiers spam des utilisateurs
4. Vérifier les logs d'envoi d'emails

### Code expiré

- Les codes expirent après 10 minutes
- L'utilisateur peut demander un nouveau code en cliquant sur "Renvoyer"
- Un nouveau code invalide automatiquement l'ancien

### Problèmes d'accès

Si un utilisateur ne peut pas se connecter :
1. Vérifier que son email est correct dans son profil
2. Vérifier que les emails ne sont pas bloqués
3. Possibilité de désactiver temporairement l'OTP
4. L'admin peut réinitialiser le mot de passe si nécessaire

## Désactivation

### Désactivation normale

Pour désactiver l'OTP :
1. Retournez dans **Paramètres de la plateforme** (Général ou Communication > Security)
2. Décochez la case **"OTP à la connexion (Email)"**
3. Cliquez sur **Enregistrer**

Les utilisateurs n'auront plus besoin d'OTP à partir de la prochaine connexion.

⚠️ **Impact immédiat sur toutes les entreprises**

### Désactivation d'urgence

En cas de problème majeur (serveur email en panne, spam massif, etc.) :

1. **Accédez immédiatement au portail admin**
2. **Désactivez l'OTP dans les paramètres**
3. **Informez toutes les entreprises par tous les canaux disponibles**
4. **Analysez et résolvez le problème**
5. **Ne réactivez qu'après avoir testé et confirmé le bon fonctionnement**

### Scénarios nécessitant une désactivation urgente

- Serveur SMTP en panne ou indisponible
- Taux de spam élevé bloquant les emails OTP
- Bug dans le système de génération/vérification des codes
- Plaintes massives des entreprises clientes
- Impossibilité de connexion généralisée

## Sécurité

### Bonnes pratiques

- Activez l'OTP pour les environnements sensibles
- Combinez avec la 2FA pour une sécurité maximale
- Informez les utilisateurs des changements
- Gardez les paramètres email sécurisés
- Surveillez les tentatives de connexion échouées

### Différence avec la 2FA

| Caractéristique | 2FA | OTP Login |
|----------------|-----|-----------|
| Fréquence | Configurable par utilisateur | Chaque connexion |
| Configuration | Par utilisateur | Globale (plateforme) |
| Méthode | Email ou TOTP | Email uniquement |
| Choix utilisateur | Oui | Non (obligatoire si activé) |

## Support

Pour toute question ou problème :
- Consultez la documentation technique
- Contactez le support Lengo360
- Vérifiez les logs de la plateforme
