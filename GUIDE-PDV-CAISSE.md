# 📚 Guide complet : Caisse vs Point de Vente (PDV)

## 🎯 Différences fondamentales

### 1. 💰 **Caisse Interne** (Comptabilité)

**Localisation**: Menu Comptabilité → Caisse Interne

**Objectif**: Gestion comptable des mouvements de trésorerie en espèces

**Fonctionnalités**:
- ✅ Enregistrement des entrées d'argent (recettes)
- ✅ Enregistrement des sorties d'argent (dépenses)
- ✅ Catégorisation des transactions
- ✅ Rapports et soldes de caisse
- ✅ Journal comptable

**Table Database**: `cash_transactions`

**Type**: Module de comptabilité

**Exemple d'usage**:
- Enregistrer un retrait d'espèces
- Noter une dépense en cash
- Suivre le solde de trésorerie

---

### 2. 🏪 **Point de Vente (POS)**

**Localisation**: Menu principal → Point de Vente (POS)

**Objectif**: Interface de vente complète pour boutiques physiques

**Fonctionnalités**:
- ✅ Interface tactile de vente
- ✅ Scan de produits
- ✅ Gestion du stock en temps réel
- ✅ Sessions de caisse (ouverture/fermeture)
- ✅ Paiements multiples (cash, carte, mobile)
- ✅ Génération automatique de factures
- ✅ QR Code pour paiements mobiles
- ✅ Statistiques de ventes en direct
- ✅ Gestion multi-boutiques
- ✅ Assignation d'employés par boutique

**Tables Database**:
- `pos_registers` (caisses enregistreuses)
- `pos_sessions` (sessions de vente)
- `warehouses` (boutiques avec type='store')
- `invoices` (factures de vente)
- `stock_levels` (stocks par boutique)

**Type**: Système de vente complet

**Exemple d'usage**:
- Vendre des produits aux clients
- Ouvrir/fermer une session de caisse
- Gérer plusieurs boutiques
- Suivre les ventes par employé

---

## 🏗️ Comment créer un Point de Vente (PDV)

### Architecture du système

Le PDV dans Lengo360 utilise les **entrepôts (warehouses)** qui sont convertis en **boutiques** avec PDV activé.

```
Entrepôt (warehouse) + type='store' + pos_enabled=true = Boutique PDV
```

### Méthode 1: Via l'interface Boutique (Recommandé)

1. **Accéder au menu**
   - Menu principal → **Boutique** → **Gestion des magasins**

2. **Créer une nouvelle boutique**
   - Cliquer sur **"+ Nouveau magasin"**
   - Remplir le formulaire:
     ```
     - Nom de la boutique: Ex. "Boutique Centre-Ville"
     - Code: Ex. "BCV001"
     - Adresse: Adresse complète
     - Ville: Ex. "Conakry"
     - Téléphone: Numéro de contact
     - Nom du gérant: Responsable de la boutique
     - Activer PDV: ✅ Coché
     ```
   - Cliquer sur **"Enregistrer"**

3. **Créer des caisses enregistreuses**
   - Onglet **"Caisses"**
   - Cliquer sur **"+ Nouvelle caisse"**
   - Remplir:
     ```
     - Boutique: Sélectionner la boutique créée
     - Numéro de caisse: Ex. "CAISSE-01"
     - Nom: Ex. "Caisse Principale"
     - Solde d'ouverture: Montant initial
     ```

4. **Assigner des employés**
   - Menu **RH** → **Gestion des employés**
   - Éditer un employé
   - Champ **"Boutique assignée"**: Sélectionner la boutique

### Méthode 2: Via la gestion des entrepôts

1. **Accéder aux entrepôts**
   - Menu **Produits & Services** → **Gestion de Stock** → **Liste des entrepôts**

2. **Créer ou modifier un entrepôt**
   - Cliquer sur **"+ Ajouter un entrepôt"**
   - Remplir les informations
   - **Type**: Sélectionner **"Boutique (Store)"**
   - **Activer le PDV**: ✅ Coché
   - **Actif**: ✅ Coché

3. **Le système convertit automatiquement**
   - L'entrepôt devient une boutique PDV
   - Accessible dans le menu "Point de Vente (POS)"

### Méthode 3: Automatique (lors de la création)

**Le système génère automatiquement un PDV par défaut lors de:**
- Création d'une nouvelle entreprise
- Si l'entreprise a le type "Produits" ou "Produits et services"
- Si le module POS est activé

**Migration SQL concernée**: `20260216170054_create_multi_store_pos_system.sql`
```sql
-- Ligne 50: Conversion automatique des entrepôts actifs en boutiques PDV
UPDATE warehouses SET type = 'store', pos_enabled = true WHERE is_active = true;
```

---

## 🔄 Workflow complet d'utilisation du PDV

### 1. **Préparation**
```
✅ Créer la boutique
✅ Créer les caisses enregistreuses
✅ Assigner des employés
✅ Configurer les stocks par boutique
✅ Avoir des produits actifs
```

### 2. **Ouverture de session**
```
1. Employé se connecte au PDV
2. Sélectionne la boutique
3. Ouvre une session de caisse
4. Entre le solde d'ouverture
```

### 3. **Vente**
```
1. Rechercher/scanner les produits
2. Ajouter au panier
3. Sélectionner le client (optionnel)
4. Choisir le mode de paiement:
   - Cash (espèces)
   - Card (carte bancaire)
   - Mobile (mobile money avec QR code ou numéro)
5. Valider la vente
6. Imprimer le reçu
```

### 4. **Fermeture de session**
```
1. Comptage de la caisse
2. Saisie du montant réel
3. Calcul automatique de l'écart
4. Fermeture de la session
5. Génération du rapport
```

---

## 📊 Tables de la base de données

### 1. **pos_registers** (Caisses enregistreuses)
```sql
- id: Identifiant unique
- company_id: Entreprise
- store_id: Boutique
- register_number: Numéro de caisse (ex: "CAISSE-01")
- name: Nom descriptif
- status: active | inactive | maintenance
- opening_balance: Solde d'ouverture
- current_balance: Solde actuel
```

### 2. **pos_sessions** (Sessions de caisse)
```sql
- id: Identifiant unique
- company_id: Entreprise
- store_id: Boutique
- register_id: Caisse utilisée
- employee_id: Employé
- user_id: Utilisateur connecté
- session_number: Numéro de session
- status: open | closed | suspended
- opening_time: Heure d'ouverture
- closing_time: Heure de fermeture
- opening_balance: Solde initial
- closing_balance: Solde final
- total_sales: Total des ventes
- total_transactions: Nombre de transactions
- cash_difference: Écart de caisse
```

### 3. **warehouses** (Boutiques)
```sql
- id: Identifiant unique
- company_id: Entreprise
- name: Nom de la boutique
- code: Code unique
- type: 'warehouse' | 'store'
- pos_enabled: Activation du PDV (boolean)
- is_active: Statut actif
```

### 4. **invoices** (Factures de vente)
```sql
- store_id: Boutique de vente (nouveau)
- pos_session_id: Session de caisse (nouveau)
- ... autres champs standards
```

---

## 🔐 Sécurité et permissions

### RLS (Row Level Security)

**pos_registers**:
- ✅ Les utilisateurs voient uniquement les caisses de leur entreprise
- ✅ Seuls les admins peuvent créer/modifier des caisses

**pos_sessions**:
- ✅ Les employés voient uniquement leurs propres sessions
- ✅ Les admins voient toutes les sessions de l'entreprise
- ✅ Un employé ne peut ouvrir qu'une session à son nom

**Isolation multi-tenant**:
- Toutes les requêtes filtrent automatiquement par `company_id`
- Impossible d'accéder aux données d'une autre entreprise

---

## 📈 Rapports et statistiques

### Fonctions disponibles

**1. `get_store_sales_stats(store_id, start_date, end_date)`**
```sql
-- Retourne:
- Total des ventes
- Nombre de transactions
- Ticket moyen
- Ventes en espèces
- Ventes par carte
- Ventes mobile money
```

**2. `get_store_available_products(store_id)`**
```sql
-- Retourne:
- Liste des produits disponibles dans la boutique
- Quantités en stock par produit
- Prix unitaires
```

**3. Vue `store_sales_summary`**
```sql
-- Vue globale par boutique:
- Nom de la boutique
- Total des transactions
- Total des ventes
- Ticket moyen
- Nombre de clients uniques
- Jours avec ventes
```

---

## 🎨 Interface utilisateur

### Composants React

**1. POSManager.tsx**
- Interface principale de vente
- Scan de produits
- Gestion du panier
- Traitement des paiements

**2. StoreManagement.tsx**
- Gestion des boutiques
- Gestion des caisses enregistreuses
- Consultation des sessions
- Statistiques par boutique

---

## 💡 Bonnes pratiques

### ✅ À faire

1. **Toujours ouvrir une session** avant de commencer les ventes
2. **Vérifier le stock** de la boutique régulièrement
3. **Fermer la session** à la fin de la journée
4. **Compter la caisse** physiquement avant de fermer
5. **Assigner chaque employé** à une boutique spécifique
6. **Utiliser des codes uniques** pour les boutiques et caisses

### ❌ À éviter

1. ❌ Ne jamais partager une session entre plusieurs employés
2. ❌ Ne pas laisser une session ouverte pendant plusieurs jours
3. ❌ Ne pas modifier le stock manuellement pendant une vente PDV
4. ❌ Ne pas vendre sans sélectionner la boutique correcte

---

## 🔧 Configuration initiale recommandée

### Pour une petite entreprise (1 boutique)

```
1. Créer 1 boutique
2. Créer 1-2 caisses enregistreuses
3. Assigner 2-3 employés
4. Configurer les produits avec stock
5. Former les employés à l'interface PDV
```

### Pour une entreprise multi-boutiques

```
1. Créer une boutique par emplacement physique
2. Créer 1-3 caisses par boutique selon le flux
3. Assigner les employés à leur boutique respective
4. Configurer le stock initial par boutique
5. Mettre en place les transferts inter-boutiques
6. Former un responsable par boutique
```

---

## 📱 Intégrations

### Paiements mobiles supportés
- Orange Money
- MTN Mobile Money
- Moov Money
- Paiement par QR Code
- Paiement par numéro de téléphone

### Futures évolutions
- 🔜 Intégration avec balance connectée
- 🔜 Scan de codes-barres
- 🔜 Fidélité client
- 🔜 Promotions automatiques
- 🔜 Synchronisation offline

---

## 🆘 Dépannage

### Problème: La boutique n'apparaît pas dans le PDV
**Solution**: Vérifier que:
- `type = 'store'` dans la table warehouses
- `pos_enabled = true`
- `is_active = true`

### Problème: Impossible d'ouvrir une session
**Solution**: Vérifier que:
- Une caisse enregistreuse existe pour cette boutique
- L'employé est bien assigné à cette boutique
- Aucune session n'est déjà ouverte pour cet employé

### Problème: Les produits n'apparaissent pas
**Solution**: Vérifier que:
- Les produits sont actifs (`is_active = true`)
- Les produits ont du stock dans cette boutique
- Les niveaux de stock sont correctement configurés

---

## 📞 Support

Pour toute question ou problème:
- Consulter la documentation complète dans `/SYSTEME-MULTI-BOUTIQUE-GUIDE.md`
- Vérifier les logs de la console navigateur
- Contacter le support technique de Lengo360

---

**Date de création**: 16 février 2026
**Version**: 1.0
**Auteur**: Système Lengo360
