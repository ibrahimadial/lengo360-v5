# Corrections Appliquées - Devis PDF et Lien

## Date : 04/02/2026

## Problèmes Identifiés

### 1. PDF téléchargé depuis le devis en ligne
**Symptômes :**
- Le PDF téléchargé n'avait pas de logo ni de cachet
- Les informations de la case "Adressé à" n'étaient pas dans la bonne case
- Les informations du devis (numéro, dates, code client) chevauchaient la case "Adressé à"

**Cause :**
Le fichier `PublicQuote.tsx` chargeait les images différemment que `QuotePDFViewer.tsx` et n'avait pas la logique pour éviter le chevauchement des informations.

**Corrections appliquées dans `src/pages/PublicQuote.tsx` :**

1. **Chargement des images (logo et cachet)**
   - Utilisation de la méthode canvas + dataURL pour convertir les images
   - Chargement depuis `company.logo_url` et `company.stamp_url` au lieu des chemins de storage
   ```typescript
   // Avant
   if (settings?.logo_path) {
     const { data: logoData } = await supabase.storage
       .from('company-assets')
       .download(settings.logo_path);
   }

   // Après
   if (company?.logo_url) {
     const img = new Image();
     img.crossOrigin = 'anonymous';
     img.onload = () => {
       const canvas = document.createElement('canvas');
       // ... conversion en dataURL pour jsPDF
     };
   }
   ```

2. **Positionnement des informations**
   - Ajout de `rightInfoYPos` pour suivre la position des informations en haut à droite
   - Utilisation de `yPos = Math.max(yPos, rightInfoYPos + 10)` pour éviter le chevauchement
   ```typescript
   // Calcul de la position pour éviter le chevauchement
   let rightInfoYPos = 27;
   doc.text(`Date de proposition : ...`, pageWidth - 15, rightInfoYPos, { align: 'right' });
   rightInfoYPos += 5;
   // ...
   yPos = Math.max(yPos, rightInfoYPos + 10);
   ```

3. **Standardisation des labels**
   - Utilisation des mêmes libellés que dans QuotePDFViewer
   - Ajout de l'affichage du NIF et TVA si disponibles
   - Labels : Tél., Email, NIF, TVA, Web

4. **Affichage du cachet et logo dans la preview HTML**
   - Correction des références pour utiliser `companyInfo.stamp_url` et `companyInfo.logo_url`

### 2. Lien du devis redirige vers l'accueil en production
**Symptômes :**
- En cliquant sur le lien du devis envoyé par email, l'utilisateur est redirigé vers la page d'accueil

**Cause :**
Le lien généré dans l'email utilisait `/public/quote/[ID]` alors que la route configurée dans l'application est `/quote/[ID]`.

**Correction appliquée dans `src/components/quotes/QuoteManager.tsx` :**

```typescript
// AVANT (ligne 300)
<a href="${window.location.origin}/public/quote/${sendingQuote.id}">

// APRÈS
<a href="${import.meta.env.VITE_PUBLIC_URL || window.location.origin}/quote/${sendingQuote.id}">
```

**Bénéfices :**
- Suppression du préfixe `/public/` incorrect
- Utilisation de la variable d'environnement `VITE_PUBLIC_URL` pour garantir l'URL correcte en production
- Fallback sur `window.location.origin` si la variable n'est pas définie

## Fichiers Modifiés

1. `src/pages/PublicQuote.tsx`
   - Chargement des images via canvas/dataURL
   - Positionnement intelligent des informations
   - Standardisation des labels
   - Affichage correct du logo et cachet

2. `src/components/quotes/QuoteManager.tsx`
   - Correction du lien du devis dans l'email
   - Utilisation de VITE_PUBLIC_URL

3. `DEBUG-QUOTE-LINK-PRODUCTION.md` (nouveau)
   - Guide de diagnostic complet pour les problèmes de production

## Vérifications Effectuées

- ✅ Build réussi sans erreurs
- ✅ Pas d'autres occurrences de `/public/quote/` dans le code
- ✅ Configuration `.htaccess` correcte pour le SPA routing
- ✅ Routes correctement définies dans `App.tsx`

## Actions Requises pour le Déploiement

1. **Rebuilder l'application**
   ```bash
   npm run build
   ```

2. **Vérifier les variables d'environnement**
   - S'assurer que `VITE_PUBLIC_URL=https://lengo360.com` est défini dans `.env.production`

3. **Déployer**
   - Uploader le contenu du dossier `dist/` vers le serveur de production
   - S'assurer que le fichier `.htaccess` est bien présent

4. **Vider les caches**
   - Cache du navigateur
   - Cache Cloudflare (si utilisé)

5. **Tester**
   - Générer un nouveau devis
   - Envoyer le devis par email
   - Cliquer sur le lien dans l'email pour vérifier qu'il fonctionne
   - Télécharger le PDF depuis le lien public et vérifier qu'il contient le logo et le cachet

## Notes Techniques

### Variables d'environnement importantes
```env
VITE_PUBLIC_URL=https://lengo360.com
VITE_SUPABASE_URL=https://votre-projet.supabase.co
VITE_SUPABASE_ANON_KEY=votre_clé_anon_supabase
```

### Configuration Apache requise
Le fichier `.htaccess` doit contenir :
```apache
<IfModule mod_rewrite.c>
    RewriteEngine On
    RewriteBase /

    # Handle SPA Routing
    RewriteCond %{REQUEST_FILENAME} !-f
    RewriteCond %{REQUEST_FILENAME} !-d
    RewriteRule ^ index.html [L]
</IfModule>

# Custom Error Pages
ErrorDocument 404 /index.html
```

## Support

Pour toute question ou problème persistant après ces corrections, référez-vous au document `DEBUG-QUOTE-LINK-PRODUCTION.md` qui contient un guide de diagnostic complet.
