# Guide d'Intégration Google Analytics et Facebook Pixel

Ce guide explique comment intégrer Google Analytics et Facebook Pixel dans Lengo360.

## Google Analytics (GA4)

### Configuration dans le Portail Admin

1. Accédez au **Portail Admin** → **Paramètres Plateforme** → **Analytics & Tracking**
2. Activez Google Analytics
3. Entrez votre **Measurement ID** (format: G-XXXXXXXXXX)
4. Sauvegardez les paramètres

### Récupération du Measurement ID

1. Connectez-vous à [Google Analytics](https://analytics.google.com/)
2. Sélectionnez votre propriété
3. Allez dans **Admin** → **Data Streams**
4. Cliquez sur votre stream web
5. Copiez le **Measurement ID**

### Événements Trackés Automatiquement

Le système track automatiquement :
- **Page views** : Toutes les pages visitées
- **Scroll depth** : Profondeur de défilement
- **Outbound clicks** : Clics vers des liens externes
- **Downloads** : Téléchargements de fichiers
- **Form submissions** : Soumissions de formulaires

### Événements Personnalisés

Les événements suivants sont automatiquement envoyés :

```javascript
// Inscription
gtag('event', 'sign_up', {
  method: 'Email'
});

// Connexion
gtag('event', 'login', {
  method: 'Email'
});

// Conversion
gtag('event', 'conversion', {
  send_to: 'AW-CONVERSION_ID/CONVERSION_LABEL',
  value: amount,
  currency: 'XOF'
});
```

## Facebook Pixel

### Configuration dans le Portail Admin

1. Accédez au **Portail Admin** → **Paramètres Plateforme** → **Analytics & Tracking**
2. Activez Facebook Pixel
3. Entrez votre **Pixel ID** (format numérique)
4. Sauvegardez les paramètres

### Récupération du Pixel ID

1. Connectez-vous à [Facebook Business Manager](https://business.facebook.com/)
2. Allez dans **Events Manager**
3. Sélectionnez votre pixel
4. Copiez le **Pixel ID**

### Événements Standard Trackés

Le système envoie automatiquement :

#### PageView
Envoyé sur chaque page visitée
```javascript
fbq('track', 'PageView');
```

#### ViewContent
Envoyé sur les pages produits/services
```javascript
fbq('track', 'ViewContent', {
  content_name: 'Product Name',
  content_category: 'Category',
  content_ids: ['product_id'],
  content_type: 'product',
  value: price,
  currency: 'XOF'
});
```

#### AddToCart
Envoyé lors de l'ajout au panier
```javascript
fbq('track', 'AddToCart', {
  content_name: 'Product Name',
  content_ids: ['product_id'],
  content_type: 'product',
  value: price,
  currency: 'XOF'
});
```

#### InitiateCheckout
Envoyé au début du processus de paiement
```javascript
fbq('track', 'InitiateCheckout', {
  content_category: 'Subscription',
  value: amount,
  currency: 'XOF'
});
```

#### Purchase
Envoyé après un paiement réussi
```javascript
fbq('track', 'Purchase', {
  content_name: 'Plan Name',
  value: amount,
  currency: 'XOF',
  content_type: 'product'
});
```

#### CompleteRegistration
Envoyé après une inscription réussie
```javascript
fbq('track', 'CompleteRegistration', {
  status: 'completed'
});
```

#### Lead
Envoyé lors de la soumission de formulaires de contact
```javascript
fbq('track', 'Lead', {
  content_category: 'Contact Form'
});
```

## LinkedIn Insight Tag

### Configuration

1. Accédez au **Portail Admin** → **Paramètres Plateforme** → **Analytics & Tracking**
2. Activez LinkedIn Insight
3. Entrez votre **Partner ID**
4. Sauvegardez

### Événements Trackés

- Page views
- Conversions personnalisées configurées dans LinkedIn Campaign Manager

## Twitter (X) Pixel

### Configuration

1. Accédez au **Portail Admin** → **Paramètres Plateforme** → **Analytics & Tracking**
2. Activez Twitter Pixel
3. Entrez votre **Pixel ID**
4. Sauvegardez

### Événements Trackés

- Page views
- Sign ups
- Purchases

## Vérification de l'Installation

### Google Analytics

1. Installez l'extension Chrome [Google Analytics Debugger](https://chrome.google.com/webstore/detail/google-analytics-debugger)
2. Activez l'extension
3. Naviguez sur votre site
4. Ouvrez la console développeur (F12)
5. Vérifiez les événements envoyés

### Facebook Pixel

1. Installez l'extension Chrome [Facebook Pixel Helper](https://chrome.google.com/webstore/detail/facebook-pixel-helper)
2. Naviguez sur votre site
3. Cliquez sur l'icône de l'extension
4. Vérifiez les événements détectés

## Respect de la Vie Privée (RGPD/CCPA)

### Consentement Utilisateur

Le système utilise **Axeptio** pour gérer le consentement :

1. Les cookies analytics ne sont chargés qu'après consentement
2. L'utilisateur peut retirer son consentement à tout moment
3. Les préférences sont sauvegardées localement

### Configuration Axeptio

Les paramètres Axeptio sont configurables dans :
**Portail Admin** → **Paramètres Plateforme** → **Widgets & Scripts**

### Données Collectées

- Pages visitées
- Temps passé sur le site
- Actions effectuées (clics, formulaires)
- Informations techniques (navigateur, OS, résolution)
- Localisation approximative (ville/région)

**Aucune donnée personnelle identifiable n'est partagée sans consentement explicite.**

## Troubleshooting

### Le Pixel Facebook ne se Charge Pas

1. Vérifiez que le Pixel ID est correct
2. Désactivez les bloqueurs de publicité
3. Vérifiez la console pour les erreurs CSP
4. Assurez-vous que l'utilisateur a donné son consentement

### Google Analytics ne Reçoit Pas de Données

1. Vérifiez le Measurement ID (format G-XXXXXXXXXX)
2. Attendez 24-48h pour voir les premières données
3. Vérifiez en mode Real-Time dans GA4
4. Assurez-vous que le consentement est donné

### Événements Personnalisés non Trackés

1. Vérifiez la console développeur pour les erreurs
2. Assurez-vous que les scripts sont chargés
3. Testez avec les outils de debug mentionnés ci-dessus

## Support

Pour toute question ou problème :
- Email : support@lengo360.com
- Documentation : docs.lengo360.com
- Ticket Support : Via le portail admin
