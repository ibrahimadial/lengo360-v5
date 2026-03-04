# Système de Déconnexion Automatique par Inactivité

## Vue d'ensemble

Le système déconnecte automatiquement les utilisateurs après **20 minutes d'inactivité** pour renforcer la sécurité de l'application.

## Fonctionnalités

### 1. Détection de l'Inactivité

Le système surveille les activités suivantes de l'utilisateur :
- Mouvement de la souris (`mousemove`)
- Clics (`mousedown`, `click`)
- Frappes au clavier (`keypress`)
- Défilement de la page (`scroll`)
- Interactions tactiles (`touchstart`)

### 2. Timeline de Déconnexion

| Temps écoulé | Action |
|--------------|--------|
| **0-15 minutes** | Activité normale, aucun avertissement |
| **15 minutes** | Affichage d'un avertissement avec compte à rebours |
| **20 minutes** | Déconnexion automatique |

### 3. Avertissement Visuel

À partir de **15 minutes** d'inactivité, un avertissement s'affiche dans le coin inférieur droit de l'écran avec :
- Une icône d'horloge
- Un message d'avertissement
- Un compte à rebours en temps réel (5:00 → 0:00)
- Un rappel que toute activité réinitialisera le timer
- Un bouton pour fermer l'avertissement

### 4. Message de Reconnexion

Lorsque l'utilisateur est déconnecté pour inactivité, un message apparaît sur la page de connexion :
> "Votre session a expiré après 20 minutes d'inactivité. Veuillez vous reconnecter."

### 5. Réinitialisation Automatique

Toute activité de l'utilisateur réinitialise automatiquement le timer :
- L'avertissement disparaît immédiatement
- Le compteur de 20 minutes redémarre à zéro
- L'utilisateur peut continuer à travailler normalement

## Architecture Technique

### Fichiers Modifiés

1. **`src/contexts/AuthContext.tsx`**
   - Ajout du paramètre `isInactivityTimeout` à la fonction `signOut()`
   - Nouveau `useEffect` pour surveiller l'inactivité
   - Timer de 20 minutes avec détection d'événements

2. **`src/pages/Login.tsx`**
   - Vérification du localStorage pour détecter `session_expired === 'inactivity'`
   - Affichage du message d'expiration de session

3. **`src/components/notifications/InactivityWarning.tsx`** (Nouveau)
   - Composant React pour l'avertissement visuel
   - Compte à rebours en temps réel
   - Gestion de la fermeture manuelle

4. **`src/pages/DashboardApp.tsx`**
   - Import et intégration du composant `InactivityWarning`

### Logique de Fonctionnement

```typescript
// Constantes
const INACTIVITY_TIMEOUT = 20 * 60 * 1000; // 20 minutes
const WARNING_TIME = 5 * 60 * 1000; // Avertissement à 15 minutes

// Événements surveillés
const activityEvents = [
  'mousedown',
  'mousemove',
  'keypress',
  'scroll',
  'touchstart',
  'click'
];

// Timer principal
inactivityTimer = setTimeout(async () => {
  await signOut(true); // true = inactivité
}, INACTIVITY_TIMEOUT);
```

## Sécurité

### Avantages
- ✅ Protection contre l'accès non autorisé sur un poste de travail non verrouillé
- ✅ Conformité avec les bonnes pratiques de sécurité
- ✅ Réduction du risque d'exposition des données sensibles
- ✅ Nettoyage automatique des sessions inactives

### Comportement de Sécurité
1. La déconnexion est **forcée** et ne peut pas être annulée
2. Le localStorage est nettoyé (`selectedPage`, etc.)
3. L'utilisateur est redirigé vers la page de connexion
4. La session Supabase est révoquée
5. Le token de session est supprimé de la base de données

## Expérience Utilisateur

### Points Positifs
- Avertissement suffisamment précoce (5 minutes avant)
- Compte à rebours visible pour anticiper
- Possibilité de rester connecté avec un simple mouvement de souris
- Message clair expliquant la raison de la déconnexion

### Gestion des Cas d'Usage
- **Utilisateur en réunion** : Le compte à rebours lui rappelle de garder sa session active
- **Pause déjeuner** : Déconnexion automatique pour sécuriser le poste
- **Fin de journée** : Pas de session ouverte pendant la nuit

## Configuration

### Modifier le Délai d'Inactivité

Pour changer la durée avant déconnexion, modifier dans `AuthContext.tsx` :

```typescript
const INACTIVITY_TIMEOUT = 30 * 60 * 1000; // 30 minutes au lieu de 20
```

### Modifier le Délai d'Avertissement

Pour changer quand l'avertissement apparaît, modifier dans `InactivityWarning.tsx` :

```typescript
const WARNING_TIME = 10 * 60 * 1000; // Avertir 10 minutes avant au lieu de 5
```

### Désactiver le Système

Pour désactiver temporairement le système, commenter le `useEffect` dans `AuthContext.tsx` :

```typescript
// useEffect(() => {
//   // Code du système d'inactivité
// }, [user, requiresMFA]);
```

## Tests

### Scénarios de Test

1. **Test du Timer**
   - Attendre 15 minutes sans bouger → L'avertissement doit apparaître
   - Attendre 20 minutes sans bouger → Déconnexion automatique

2. **Test de Réinitialisation**
   - Voir l'avertissement apparaître
   - Bouger la souris → L'avertissement doit disparaître
   - Le timer doit recommencer à zéro

3. **Test du Message**
   - Se faire déconnecter pour inactivité
   - Vérifier que le message s'affiche sur la page de login

4. **Test Multi-Onglets**
   - Ouvrir plusieurs onglets de l'application
   - L'inactivité doit être détectée indépendamment dans chaque onglet

## Maintenance

### Points de Vigilance
- Le timer utilise `setTimeout` et `setInterval` qui doivent être nettoyés
- Les écouteurs d'événements sont ajoutés au `document` et doivent être supprimés
- Le `localStorage` est utilisé pour communiquer entre les pages

### Métriques à Surveiller
- Nombre de déconnexions pour inactivité par jour
- Temps moyen avant déconnexion
- Taux de faux positifs (utilisateurs actifs déconnectés par erreur)

## Conclusion

Ce système améliore significativement la sécurité de l'application en garantissant qu'aucune session ne reste active indéfiniment. L'expérience utilisateur reste fluide grâce à l'avertissement précoce et au compte à rebours visible.
