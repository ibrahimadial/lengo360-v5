# OTP Login - Récapitulatif Rapide

## En bref

✅ **Où activer** : Portail Admin > Paramètres de la plateforme > Général (ou Communication > Security)

✅ **Portée** : **TOUTES les entreprises** et **TOUS les utilisateurs** de la plateforme

✅ **Effet** : Obligatoire à chaque connexion (après email/mot de passe et 2FA si activée)

✅ **Fonctionnement** : Code à 6 chiffres envoyé par email, valide 10 minutes

## Interface Admin

```
┌─────────────────────────────────────────────────────┐
│  🛡️ OTP à la connexion (Email) [Sécurité renforcée] │
│                                                      │
│  ☐ Activé / ☑️ Désactivé                            │
│                                                      │
│  Exige un code de vérification envoyé par email     │
│  à chaque connexion                                  │
│                                                      │
│  🛡️ Protection maximale contre les accès non        │
│     autorisés                                        │
│                                                      │
│  ⚠️ ATTENTION : Paramètre global de la plateforme   │
│  S'applique à TOUTES les entreprises abonnées       │
└─────────────────────────────────────────────────────┘
```

## Flux utilisateur

```
1. Email + Mot de passe
         ↓
2. 2FA (si activée par l'utilisateur)
         ↓
3. OTP (si activé au niveau plateforme) ← VOUS ÊTES ICI
   ├─ Modal s'affiche
   ├─ Email envoyé avec code
   ├─ Utilisateur entre le code
   └─ Validation
         ↓
4. Connexion réussie ✅
```

## Checklist avant activation

```
☐ Système email configuré et testé
☐ Entreprises informées 48h à l'avance
☐ Guide utilisateur distribué
☐ Support disponible
☐ Activation pendant période creuse
☐ Plan de désactivation d'urgence prêt
```

## Actions

### Activer
1. Cocher la case "OTP à la connexion (Email)"
2. Cliquer "Enregistrer"
3. **Impact immédiat sur toute la plateforme**

### Désactiver
1. Décocher la case "OTP à la connexion (Email)"
2. Cliquer "Enregistrer"
3. **Impact immédiat sur toute la plateforme**

## Support

### Problèmes courants

| Problème | Solution rapide |
|----------|----------------|
| Code non reçu | Vérifier spam, cliquer "Renvoyer" |
| Code expiré | Demander nouveau code (bouton "Renvoyer") |
| Mauvais code | Vérifier les chiffres, réessayer |
| Email en panne | **Désactiver l'OTP immédiatement** |

### Urgence

En cas de problème majeur :
1. **Désactiver l'OTP dans le portail**
2. **Informer toutes les entreprises**
3. **Résoudre le problème**
4. **Réactiver après tests**

## Important à retenir

⚠️ **UN SEUL PARAMÈTRE = TOUTE LA PLATEFORME**

Quand vous activez/désactivez l'OTP :
- ✅ Effet sur **toutes les entreprises** (A, B, C, D...)
- ✅ Effet sur **tous les utilisateurs** (100, 1000, 10000...)
- ✅ Effet **immédiat** (dès la prochaine connexion)
- ❌ Impossible d'exempter une entreprise spécifique
- ❌ Impossible d'exempter un utilisateur spécifique

## Documentation complète

📄 **OTP-LOGIN-GUIDE.md** : Guide complet d'utilisation
📄 **OTP-LOGIN-PORTEE-GLOBALE.md** : Explication de la portée globale
📄 **OTP-LOGIN-TECHNIQUE.md** : Documentation technique détaillée

---

**Support** : Pour toute question, consultez la documentation complète ou contactez l'équipe technique.
