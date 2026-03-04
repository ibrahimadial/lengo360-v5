# Guide Flash Info - Informations aux Entreprises Abonnées

## Vue d'ensemble

Le système **Flash Info** permet aux administrateurs du portail d'envoyer des messages importants en temps réel à toutes les entreprises abonnées. Ces messages s'affichent en haut de l'application sous forme de bannière colorée.

## Accès

**Portail Admin** > **Communication** > **Flash Info**

## Fonctionnalités

### 1. Types de messages

- **Info** (Bleu) : Informations générales
- **Succès** (Vert) : Annonces positives, nouvelles fonctionnalités
- **Avertissement** (Jaune/Orange) : Messages d'attention, maintenances prévues
- **Erreur** (Rouge) : Alertes urgentes, problèmes critiques

### 2. Paramètres disponibles

- **Titre** : Titre court du message
- **Message** : Contenu détaillé
- **Type** : Choix du type de message (info, succès, avertissement, erreur)
- **Date de début** : Quand le message commence à s'afficher
- **Date de fin** : Quand le message cesse de s'afficher (optionnel)
- **Actif** : Active/désactive l'affichage du message

### 3. Affichage

- La Flash Info apparaît en haut de l'application
- Elle est visible sur toutes les pages du dashboard
- L'utilisateur peut la fermer en cliquant sur le bouton X
- Une fois fermée, elle ne réapparaît pas pendant la session
- Elle réapparaît automatiquement lors de la prochaine connexion

### 4. Actualisation en temps réel

- Les modifications sont visibles immédiatement
- Pas besoin de rafraîchir la page
- Utilise Supabase Realtime pour la synchronisation

## Cas d'usage

### 1. Maintenance programmée
```
Type: Avertissement
Titre: Maintenance prévue
Message: Une maintenance est prévue le 15 mars de 2h à 4h du matin.
         L'application sera temporairement indisponible.
Date de début: 10/03/2026 08:00
Date de fin: 15/03/2026 05:00
```

### 2. Nouvelle fonctionnalité
```
Type: Succès
Titre: Nouvelle fonctionnalité disponible
Message: Découvrez notre nouvelle gestion de codes promo !
         Créez des offres pour fidéliser vos clients.
Date de début: 26/02/2026 09:00
Date de fin: 05/03/2026 23:59
```

### 3. Information importante
```
Type: Info
Titre: Rappel d'expiration d'abonnement
Message: Votre abonnement expire bientôt.
         Profitez de 20% de réduction avec le code FIDELITE50.
Date de début: 20/02/2026 00:00
Date de fin: 28/02/2026 23:59
```

### 4. Alerte urgente
```
Type: Erreur
Titre: Problème technique résolu
Message: Le problème de connexion a été résolu.
         Merci de votre patience.
Date de début: 26/02/2026 10:00
Date de fin: 26/02/2026 15:00
```

## Base de données

### Table `flash_infos`
```sql
- id (uuid)
- title (text) - Titre du message
- message (text) - Contenu du message
- type (text) - Type: info, success, warning, error
- is_active (boolean) - Statut actif/inactif
- start_date (timestamptz) - Date de début d'affichage
- end_date (timestamptz) - Date de fin d'affichage (nullable)
- created_at (timestamptz)
- updated_at (timestamptz)
```

## Composants

### FlashInfoManager (Portail Admin)
**Fichier** : `src/components/platform/FlashInfoManager.tsx`

Permet de :
- Créer de nouvelles Flash Info
- Modifier les Flash Info existantes
- Activer/Désactiver rapidement
- Supprimer les Flash Info obsolètes
- Voir la liste complète avec filtres

### FlashInfo (Application)
**Fichier** : `src/components/common/FlashInfo.tsx`

Affiche :
- La bannière en haut de l'application
- L'icône appropriée selon le type
- Le bouton de fermeture
- Gère la persistance (session storage)

## Intégration

### Dans DashboardApp.tsx
```typescript
import FlashInfo from '../components/common/FlashInfo';

// Dans le render
<div className="flex flex-col h-screen bg-gray-50 overflow-hidden">
  <FlashInfo />
  {/* Reste de l'application */}
</div>
```

## Realtime

Le système utilise Supabase Realtime pour synchroniser automatiquement :
- Les nouvelles Flash Info
- Les modifications
- Les suppressions
- Les changements de statut

Aucune action manuelle n'est requise de la part des utilisateurs.

## Bonnes pratiques

### 1. Messages clairs et concis
- Titre court (5-10 mots maximum)
- Message informatif mais bref
- Appel à l'action clair si nécessaire

### 2. Utilisation appropriée des types
- **Info** : Informations générales non urgentes
- **Succès** : Bonnes nouvelles, améliorations
- **Avertissement** : À lire avec attention mais non critique
- **Erreur** : Urgent, nécessite une action immédiate

### 3. Durée d'affichage
- Messages urgents : Quelques heures à 1 jour
- Informations importantes : 3-7 jours
- Nouvelles fonctionnalités : 1-2 semaines
- Ne pas laisser de Flash Info active indéfiniment

### 4. Fréquence
- Éviter trop de Flash Info simultanées
- Une seule Flash Info à la fois est recommandée
- Espacer les messages pour éviter la fatigue

## Exemples d'utilisation marketing

### Promotion d'abonnement
```
Type: Info
Titre: Offre spéciale réabonnement
Message: Profitez de 50% de réduction sur votre réabonnement
         avec le code FIDELITE50. Offre valable jusqu'au 31 mars.
Date de début: 01/03/2026
Date de fin: 31/03/2026
```

### Lancement de fonctionnalité
```
Type: Succès
Titre: Nouveauté : Codes Promo
Message: Créez des codes promo personnalisés pour fidéliser
         vos clients. Rendez-vous dans Paramètres > Paiement.
Date de début: 26/02/2026
Date de fin: 12/03/2026
```

### Rappel d'événement
```
Type: Info
Titre: Webinaire gratuit demain
Message: Rejoignez notre webinaire sur la gestion de stock
         demain à 14h. Inscription dans l'espace Événements.
Date de début: 24/02/2026
Date de fin: 25/02/2026 14:00
```

## Sécurité

- RLS désactivé pour les administrateurs du portail
- Seuls les admins du portail peuvent créer/modifier
- Les entreprises peuvent uniquement voir les Flash Info actives
- Pas de modification possible côté entreprise

## Performance

- Mise en cache dans le sessionStorage
- Rechargement uniquement lors de modifications
- Abonnement Realtime optimisé
- Affichage conditionnel (uniquement si actif et dans la période)

## Dépannage

### La Flash Info ne s'affiche pas
1. Vérifier que `is_active = true`
2. Vérifier les dates (start_date <= maintenant <= end_date)
3. Vérifier que l'utilisateur ne l'a pas fermée (sessionStorage)
4. Effacer le sessionStorage et rafraîchir

### La Flash Info reste affichée
1. Vérifier la date de fin
2. Désactiver manuellement si nécessaire
3. Supprimer si obsolète

### Modifications non visibles
1. Vérifier que Realtime fonctionne
2. Rafraîchir la page
3. Vérifier les logs du navigateur
