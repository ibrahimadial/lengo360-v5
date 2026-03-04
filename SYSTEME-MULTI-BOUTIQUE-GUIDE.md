# Système Multi-Boutique pour Point de Vente

## Vue d'ensemble

Le système multi-boutique permet à une entreprise ayant plusieurs points de vente physiques (boutiques) de gérer efficacement :
- **Le stock par boutique** : Chaque boutique a son propre inventaire
- **Les employés par boutique** : Assignation d'employés à des boutiques spécifiques
- **Les ventes par boutique** : Traçabilité complète des transactions
- **Les sessions de caisse** : Ouverture/fermeture avec rapprochement comptable
- **Les rapports par boutique** : Analyses de performance boutique par boutique

## Architecture de la base de données

### Tables principales

#### 1. **warehouses (boutiques)**
- Champ `type` : 'warehouse' (entrepôt) ou 'store' (boutique)
- Champ `pos_enabled` : Active le PDV sur la boutique
- Une boutique = un entrepôt avec PDV activé

#### 2. **pos_registers (caisses enregistreuses)**
- Chaque boutique peut avoir plusieurs caisses
- Traçabilité du solde d'ouverture et courant
- Statuts : active, inactive, maintenance

#### 3. **pos_sessions (sessions de caisse)**
- Session ouverte par un employé sur une caisse
- Enregistrement des ventes, montants, écarts
- Statuts : open, closed, suspended

#### 4. **stock_levels (niveaux de stock)**
- Stock par produit ET par boutique/entrepôt
- Permet les transferts inter-boutiques
- Seuils de réapprovisionnement configurables

#### 5. **invoices (enrichi)**
- Nouvelle colonne `store_id` : boutique où la vente a été faite
- Nouvelle colonne `pos_session_id` : session de caisse associée

#### 6. **employees (enrichi)**
- Nouvelle colonne `store_id` : boutique assignée (optionnel)
- Si assigné, l'employé ne voit QUE sa boutique sur le PDV

## Composants créés

### 1. StoreManagement (`/src/components/pos/StoreManagement.tsx`)

Composant complet de gestion avec 3 onglets :

#### Onglet Boutiques
- Créer/modifier/supprimer des boutiques
- Activer/désactiver le PDV par boutique
- Gérer les informations : nom, code, adresse, responsable

#### Onglet Caisses
- Créer des caisses enregistreuses par boutique
- Définir les soldes d'ouverture
- Gérer les statuts (actif/inactif/maintenance)

#### Onglet Sessions
- Visualiser toutes les sessions de caisse
- Voir les statistiques par session
- Suivi des ventes et écarts de caisse

### 2. POSManager amélioré

#### Nouvelles fonctionnalités
- **Sélection de boutique** : Menu déroulant dans le header
- **Stock par boutique** : Affichage du stock disponible dans LA boutique sélectionnée
- **Ventes traçées** : Chaque vente enregistre la boutique
- **Mouvements de stock** : Création automatique de mouvements lors des ventes

#### Sécurité
- Un employé assigné à une boutique ne voit QUE cette boutique
- Impossible de changer de boutique pour un employé assigné
- Isolation complète des données entre boutiques

### 3. EmployeeManager amélioré

Nouveau champ dans le formulaire d'employé :
- **Boutique assignée** (optionnel)
- Si assigné : accès restreint à cette boutique uniquement
- Si non assigné : accès à toutes les boutiques (admin/DG)

## Fonctions utiles

### `get_store_sales_stats(store_id, start_date, end_date)`
Retourne les statistiques de vente d'une boutique :
- Total des ventes
- Nombre de transactions
- Ticket moyen
- Répartition par méthode de paiement (cash, card, mobile)

### `get_store_available_products(store_id)`
Retourne tous les produits disponibles dans une boutique avec leur stock

## Cas d'usage

### Cas 1 : Restaurant avec 3 franchises
```
Entreprise: "Chez Mamadou"
  ├── Boutique A: "Franchise Kaloum"
  │   ├── Caisse 1, Caisse 2
  │   ├── Employés: 5 serveurs, 2 caissiers
  │   └── Stock: Produits propres à ce site
  ├── Boutique B: "Franchise Matam"
  │   ├── Caisse 1
  │   ├── Employés: 3 serveurs, 1 caissier
  │   └── Stock: Produits propres à ce site
  └── Boutique C: "Franchise Ratoma"
      ├── Caisse 1, Caisse 2
      ├── Employés: 4 serveurs, 2 caissiers
      └── Stock: Produits propres à ce site
```

### Cas 2 : Magasin de vêtements
- Boutique 1 : Centre-ville (produits fashion)
- Boutique 2 : Marché (produits populaires)
- Transferts inter-boutiques selon les besoins

## Workflow complet

### 1. Configuration initiale
1. Créer les boutiques dans "Gestion Multi-Boutique"
2. Créer les caisses pour chaque boutique
3. Assigner les employés aux boutiques (optionnel)

### 2. Gestion du stock
1. Ajouter les produits dans "Produits & Services"
2. Configurer le stock par boutique dans "Entrepôts & Stock"
3. Les transferts se font via "Mouvements de stock"

### 3. Utilisation du PDV
1. Employé sélectionne SA boutique (ou boutique auto-sélectionnée si assigné)
2. Les produits affichés = stock disponible DANS cette boutique
3. Vente enregistrée avec `store_id` et `pos_session_id`
4. Stock mis à jour automatiquement dans `stock_levels`

### 4. Rapports et analyses
- Vue "Sessions" : Voir les performances par caisse
- Vue "Statistiques" : Comparer les boutiques entre elles
- Fonction SQL `get_store_sales_stats()` pour analyses avancées

## Sécurité et isolation

### RLS (Row Level Security) actif sur toutes les tables
- Un employé ne voit que les données de son entreprise
- Si assigné à une boutique : ne voit QUE cette boutique
- Les admins/DG voient toutes les boutiques de leur entreprise

### Traçabilité complète
- Qui a vendu quoi, où et quand
- Écarts de caisse détectés et enregistrés
- Mouvements de stock tracés avec référence à la vente

## Migration appliquée

Fichier : `create_multi_store_pos_system.sql`

Modifications sans casse :
- ✅ Colonnes ajoutées avec valeurs par défaut
- ✅ Pas de suppression de données
- ✅ Compatible avec l'existant
- ✅ Mise à jour automatique des warehouses actifs

## Prochaines étapes possibles

1. **Transferts inter-boutiques** : Interface dédiée
2. **Rapports avancés** : Dashboard comparatif boutiques
3. **Inventaires par boutique** : Comptage physique du stock
4. **Planning employés** : Rotation entre boutiques
5. **Objectifs par boutique** : Gamification et challenges

## Notes importantes

- Les warehouses existants restent en type 'warehouse'
- Seuls les warehouses avec `pos_enabled=true` apparaissent dans le PDV
- Un produit peut avoir un stock différent dans chaque boutique
- Les ventes PDV créent automatiquement des mouvements de stock
