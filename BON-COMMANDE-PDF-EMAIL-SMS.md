# Génération et envoi de bons de commande (PDF, Email, SMS)

## Fonctionnalité implémentée

Le système permet maintenant de générer les bons de commande en PDF et de les envoyer par email ou SMS directement depuis l'application.

## Fichiers créés

### 1. Générateur de PDF pour les commandes
**Fichier** : `src/utils/orderPDFGenerator.ts`

Générateur de PDF professionnel pour les bons de commande avec :
- Logo et cachet de l'entreprise
- Informations de l'entreprise et du client/fournisseur
- Distinction visuelle entre commande client et commande fournisseur
- Liste détaillée des articles avec quantités, prix, TVA
- Calculs automatiques (sous-total, TVA, remises, frais de livraison)
- Adresse de livraison
- Notes et remarques
- Statut de la commande
- Date de livraison prévue
- Personnalisation avec couleur d'en-tête configurable

### 2. Visualiseur de PDF avec actions
**Fichier** : `src/components/orders/OrderPDFViewer.tsx`

Composant modal pour :
- Prévisualiser le PDF du bon de commande
- Télécharger le PDF localement
- Envoyer par email avec le PDF en pièce jointe
- Envoyer par SMS avec notification
- Interface utilisateur intuitive avec messages de succès/erreur

### 3. Intégration dans la liste des commandes
**Fichier modifié** : `src/components/orders/OrderList.tsx`

Ajout d'un bouton "Voir le PDF" dans le menu d'actions de chaque commande.

## Utilisation

### 1. Visualiser le PDF d'une commande

1. Aller dans la section "Commandes"
2. Cliquer sur le menu (trois points) d'une commande
3. Sélectionner "Voir le PDF"
4. Le PDF s'affiche dans une fenêtre modale

### 2. Télécharger le PDF

Dans la fenêtre de prévisualisation :
- Cliquer sur le bouton "Télécharger"
- Le fichier est téléchargé au format : `[NUMERO_COMMANDE].pdf`

### 3. Envoyer par email

Dans la fenêtre de prévisualisation :
- Cliquer sur le bouton "Envoyer par email"
- Le système :
  - Récupère l'email du client/fournisseur
  - Génère le PDF
  - Envoie l'email avec le PDF en pièce jointe
  - Affiche un message de succès ou d'erreur

**Contenu de l'email** :
```
Objet : Bon de commande [NUMERO_COMMANDE]

Bonjour,

Veuillez trouver ci-joint le bon de commande [NUMERO_COMMANDE].

Cordialement,
[Nom de l'entreprise]

Pièce jointe : [NUMERO_COMMANDE].pdf
```

### 4. Envoyer par SMS

Dans la fenêtre de prévisualisation :
- Cliquer sur le bouton "Envoyer par SMS"
- Le système :
  - Récupère le numéro de téléphone du client/fournisseur
  - Envoie un SMS de notification
  - Affiche un message de succès ou d'erreur

**Contenu du SMS** :
```
[Nom entreprise] : Nouveau bon de commande [NUMERO_COMMANDE].
Montant: [MONTANT] [DEVISE].
Consultez vos emails pour plus de détails.
```

## Caractéristiques techniques

### Génération du PDF

1. **Récupération des données** :
   - Informations de la commande
   - Informations de l'entreprise
   - Paramètres de l'entreprise (logo, cachet, couleurs)
   - Informations du client ou fournisseur
   - Liste des articles de la commande

2. **Mise en page** :
   - Format A4
   - Marges standardisées
   - En-tête avec logo ou nom de l'entreprise
   - Bande de couleur personnalisable
   - **Cadres délimitant les informations Entreprise et Client/Fournisseur**
   - Tableau des articles avec colonnes alignées
   - **Formatage des montants avec espaces pour les milliers (ex: 1 000 000.00)**
   - Totaux calculés automatiquement
   - Pied de page avec cachet (si configuré)

3. **Gestion des images** :
   - Conversion automatique en base64
   - Redimensionnement intelligent
   - Préservation des proportions

### Envoi par email

- Utilise la fonction Edge `send-email`
- Récupère les paramètres email de l'entreprise
- Joint le PDF en base64
- Format HTML professionnel
- Gestion des erreurs complète

### Envoi par SMS

- Utilise la fonction Edge `send-lengo-sms`
- Récupère les paramètres SMS de l'entreprise
- Message court et informatif
- Gestion des erreurs complète

## Prérequis

### Configuration email

L'envoi par email nécessite la configuration des paramètres email dans :
- Paramètres > Email
- Fournisseur email configuré (Elastic Email, SMTP, etc.)

### Configuration SMS

L'envoi par SMS nécessite la configuration des paramètres SMS dans :
- Paramètres > SMS
- Compte Lengo Pay configuré avec crédits SMS

## Différences Commande Client vs Fournisseur

| Élément | Commande Client | Commande Fournisseur |
|---------|----------------|----------------------|
| Titre du PDF | "BON DE COMMANDE" | "BON DE COMMANDE" |
| Label section droite | "CLIENT" | "FOURNISSEUR" |
| Destinataire | Client | Fournisseur |
| Email récupéré depuis | Table `customers` | Table `suppliers` |
| Téléphone récupéré depuis | Table `customers` | Table `suppliers` |
| Champ utilisé | `customer_id` | `supplier_id` |

## Messages d'erreur

### Erreurs d'envoi email
- "Aucune adresse email trouvée pour ce destinataire"
- "Erreur lors de l'envoi de l'email"
- Erreur détaillée du serveur email

### Erreurs d'envoi SMS
- "Aucun numéro de téléphone trouvé pour ce destinataire"
- "Erreur lors de l'envoi du SMS"
- Erreur détaillée du service SMS

## Messages de succès

- ✅ "Email envoyé avec succès !"
- ✅ "SMS envoyé avec succès !"

Les messages s'affichent pendant 3 secondes puis disparaissent automatiquement.

## Sécurité

1. **Authentification** : L'utilisateur doit être connecté
2. **Autorisation** : Seules les commandes de l'entreprise de l'utilisateur sont accessibles
3. **Validation** :
   - Vérification de l'existence du destinataire
   - Vérification des coordonnées (email/téléphone)
   - Validation du company_id
4. **Protection des données** :
   - Les PDFs sont générés à la volée (pas de stockage)
   - Les emails transitent par des services sécurisés
   - Les SMS utilisent des services certifiés

## Limitations

1. **Taille du PDF** : Pas de limite pratique avec jsPDF
2. **Email** :
   - Nécessite une configuration email valide
   - Limites selon le fournisseur email
3. **SMS** :
   - Nécessite des crédits SMS suffisants
   - Limites de caractères du SMS (message court)
4. **Formats supportés** :
   - PDF uniquement pour le moment
   - Pas de Word ou Excel

## Améliorations futures possibles

1. **Personnalisation du message** :
   - Permettre à l'utilisateur de personnaliser le message email
   - Ajouter un champ "Message personnalisé" dans la modal

2. **Historique des envois** :
   - Logger les envois d'emails et SMS
   - Afficher l'historique dans la fiche commande

3. **Modèles d'emails** :
   - Créer des modèles prédéfinis
   - Permettre la personnalisation avancée

4. **Envoi groupé** :
   - Envoyer plusieurs commandes à la fois
   - Sélection multiple dans la liste

5. **Formats supplémentaires** :
   - Export Excel
   - Export Word
   - Impression directe

## Tests recommandés

### Test 1 : Génération du PDF
1. ✅ Créer une commande client avec plusieurs articles
2. ✅ Ouvrir le PDF
3. ✅ Vérifier que toutes les informations sont présentes
4. ✅ Vérifier le logo et le cachet
5. ✅ Télécharger le PDF et l'ouvrir

### Test 2 : Envoi par email
1. ✅ Configurer les paramètres email
2. ✅ Créer une commande avec un client ayant un email
3. ✅ Envoyer par email
4. ✅ Vérifier la réception de l'email
5. ✅ Vérifier que le PDF est bien joint

### Test 3 : Envoi par SMS
1. ✅ Configurer les paramètres SMS
2. ✅ Créer une commande avec un client ayant un téléphone
3. ✅ Envoyer par SMS
4. ✅ Vérifier la réception du SMS
5. ✅ Vérifier le contenu du message

### Test 4 : Gestion d'erreurs
1. ✅ Tenter d'envoyer un email à un client sans email
2. ✅ Vérifier le message d'erreur
3. ✅ Tenter d'envoyer un SMS à un client sans téléphone
4. ✅ Vérifier le message d'erreur

### Test 5 : Commande fournisseur
1. ✅ Créer une commande fournisseur
2. ✅ Ouvrir le PDF
3. ✅ Vérifier que le titre indique "FOURNISSEUR"
4. ✅ Vérifier que les informations du fournisseur sont affichées
5. ✅ Envoyer par email et SMS

## Support

En cas de problème :
1. Vérifier la configuration email/SMS dans les paramètres
2. Vérifier que le client/fournisseur a un email/téléphone
3. Consulter les logs de l'application
4. Contacter le support technique

---

Date d'implémentation : 6 février 2026
