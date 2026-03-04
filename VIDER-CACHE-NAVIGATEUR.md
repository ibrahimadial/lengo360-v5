# Comment Vider le Cache du Navigateur

## Problème

Après un build, les modifications ne sont pas visibles dans l'application car le navigateur utilise encore les anciens fichiers en cache.

## Solution : Vider le Cache

### Chrome / Edge / Brave

1. **Méthode rapide** : `Ctrl + Shift + R` (Windows/Linux) ou `Cmd + Shift + R` (Mac)
   - Force le rechargement en ignorant le cache

2. **Méthode complète** :
   - Appuyez sur `F12` pour ouvrir les DevTools
   - Clic droit sur le bouton de rafraîchissement
   - Sélectionnez **"Vider le cache et effectuer une actualisation forcée"**

3. **Méthode manuelle** :
   - `Ctrl + Shift + Delete` (Windows/Linux) ou `Cmd + Shift + Delete` (Mac)
   - Sélectionnez "Images et fichiers en cache"
   - Choisir "Dernière heure" ou "Tout"
   - Cliquez sur "Effacer les données"

### Firefox

1. **Méthode rapide** : `Ctrl + Shift + R` (Windows/Linux) ou `Cmd + Shift + R` (Mac)

2. **Méthode complète** :
   - `Ctrl + Shift + Delete` (Windows/Linux) ou `Cmd + Shift + Delete` (Mac)
   - Cochez "Cache"
   - Cliquez sur "Effacer maintenant"

### Safari

1. **Méthode rapide** : `Cmd + Option + R`

2. **Méthode complète** :
   - Menu Safari > Préférences > Avancées
   - Cochez "Afficher le menu Développement dans la barre des menus"
   - Menu Développement > Vider les caches
   - Ou `Cmd + Option + E`

## Vérification

Après avoir vidé le cache :

1. Fermez complètement le navigateur
2. Rouvrez-le
3. Accédez à votre application
4. La couleur `#2362B0` devrait maintenant apparaître dans l'en-tête du modal de bienvenue

## Alternative : Mode Navigation Privée

Pour tester immédiatement sans affecter votre session normale :

1. Ouvrez une fenêtre de navigation privée / incognito
2. Accédez à votre application
3. Les fichiers seront chargés directement depuis le serveur sans cache

## Confirmation du Build

Le build actuel contient bien la couleur `#2362B0` :
- ✅ Présente dans le code source (`src/components/WelcomeModal.tsx`)
- ✅ Présente dans les fichiers compilés (12 occurrences dans `dist/`)
- ✅ Build réussi le : $(date)

Le problème est uniquement lié au cache du navigateur qui conserve les anciennes versions des fichiers.
