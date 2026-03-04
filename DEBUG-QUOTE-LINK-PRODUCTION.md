# Diagnostic - Lien Devis Redirige vers Accueil en Production

## Problème
Lorsqu'on clique sur le lien du devis envoyé par email en production, on est redirigé vers la page d'accueil au lieu de voir le devis.

## ✅ SOLUTION APPLIQUÉE
**Le problème a été identifié et corrigé !**

Le lien généré dans l'email utilisait `/public/quote/[ID]` alors que la route configurée dans l'application est `/quote/[ID]`.

**Correction appliquée dans QuoteManager.tsx :**
- Ancien lien : `${window.location.origin}/public/quote/${sendingQuote.id}`
- Nouveau lien : `${import.meta.env.VITE_PUBLIC_URL || window.location.origin}/quote/${sendingQuote.id}`

Cette correction :
1. Supprime le préfixe `/public/` incorrect
2. Utilise la variable d'environnement `VITE_PUBLIC_URL` pour garantir l'URL correcte en production
3. Utilise `window.location.origin` comme fallback

**Actions à effectuer en production :**
1. Rebuilder l'application : `npm run build`
2. S'assurer que `VITE_PUBLIC_URL=https://lengo360.com` est défini dans le fichier `.env` de production
3. Redéployer l'application
4. Vider le cache Cloudflare si utilisé

## Configuration Actuelle
- Route dans App.tsx : ✅ Configurée correctement (ligne 195-196)
- .htaccess : ✅ Configuré pour SPA routing
- Lien dans l'email : ✅ Corrigé pour utiliser `/quote/[ID]`

## Causes Possibles et Solutions

### 1. Cache du Navigateur
**Symptôme** : Le navigateur garde en cache une ancienne version de l'application.

**Solution** :
- Vider le cache du navigateur
- Tester en mode navigation privée
- Hard refresh : `Ctrl+Shift+R` (Windows) ou `Cmd+Shift+R` (Mac)

### 2. .htaccess Non Déployé ou Ignoré
**Symptôme** : Le serveur Apache n'utilise pas le fichier .htaccess.

**Vérifications** :
```bash
# Sur le serveur, vérifier que le .htaccess existe dans le dossier de production
ls -la /chemin/vers/production/.htaccess

# Vérifier que mod_rewrite est activé
apachectl -M | grep rewrite
# ou
apache2ctl -M | grep rewrite

# Vérifier que AllowOverride est activé dans la configuration Apache
# Dans le fichier de configuration du site (/etc/apache2/sites-available/lengo360.conf)
# Il doit y avoir : AllowOverride All
```

**Solution si .htaccess est ignoré** :
Ajouter dans la configuration Apache du site (`/etc/apache2/sites-available/lengo360.conf`) :
```apache
<Directory /var/www/lengo360>
    AllowOverride All
    Require all granted
</Directory>
```

Puis redémarrer Apache :
```bash
sudo systemctl restart apache2
```

### 3. Variable d'Environnement VITE_PUBLIC_URL
**Symptôme** : Les liens générés pointent vers une mauvaise URL.

**Vérification** :
Dans le fichier `.env.production` (ou équivalent) sur le serveur, vérifier :
```
VITE_PUBLIC_URL=https://lengo360.com
```

**Solution** :
- S'assurer que la variable est bien définie
- Rebuilder l'application avec la bonne variable d'environnement
- Redéployer

### 4. Cloudflare Cache ou Règles de Redirection
**Symptôme** : Cloudflare met en cache les erreurs 404 ou a des règles de redirection.

**Solution** :
1. Se connecter à Cloudflare
2. Aller dans l'onglet "Caching"
3. Cliquer sur "Purge Everything"
4. Vérifier les règles de redirection dans "Rules" → "Page Rules"
5. S'assurer qu'aucune règle ne redirige `/quote/*` vers `/`

### 5. Build Non Complet
**Symptôme** : Le build n'inclut pas tous les fichiers nécessaires.

**Solution** :
```bash
# Rebuilder en local
npm run build

# Vérifier que dist/.htaccess existe
ls -la dist/.htaccess

# Si .htaccess n'existe pas dans dist/, le copier
cp public/.htaccess dist/.htaccess

# Redéployer tout le dossier dist/ en production
```

### 6. Configuration Apache Principale
**Symptôme** : La configuration Apache principale bloque les rewrites.

**Vérification** :
Le fichier de configuration du site doit ressembler à ceci :
```apache
<VirtualHost *:80>
    ServerName lengo360.com
    DocumentRoot /var/www/lengo360

    <Directory /var/www/lengo360>
        Options -Indexes +FollowSymLinks
        AllowOverride All
        Require all granted
    </Directory>

    # Redirection HTTPS
    RewriteEngine On
    RewriteCond %{HTTPS} off
    RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
</VirtualHost>

<VirtualHost *:443>
    ServerName lengo360.com
    DocumentRoot /var/www/lengo360

    <Directory /var/www/lengo360>
        Options -Indexes +FollowSymLinks
        AllowOverride All
        Require all granted
    </Directory>

    # SSL Configuration
    SSLEngine on
    SSLCertificateFile /path/to/certificate.crt
    SSLCertificateKeyFile /path/to/private.key
    SSLCertificateChainFile /path/to/chain.crt
</VirtualHost>
```

## Test de Diagnostic

### Test 1 : Accès Direct
Tester directement dans le navigateur :
```
https://lengo360.com/quote/[ID_DU_DEVIS]
```

**Résultat attendu** : Affichage de la page du devis
**Si redirection vers accueil** : Problème de routing côté serveur

### Test 2 : Console du Navigateur
1. Ouvrir DevTools (F12)
2. Aller dans l'onglet "Network"
3. Accéder au lien du devis
4. Vérifier la réponse du serveur

**Résultat attendu** : Status 200 avec index.html
**Si erreur 404** : .htaccess non pris en compte

### Test 3 : Vérification du Lien Généré
Dans le composant qui génère le lien (QuotePDFViewer.tsx), vérifier que le lien est correct :
```typescript
console.log('Lien généré:', link); // Doit être : https://lengo360.com/quote/[ID]
```

## Solution Recommandée (Étapes)

1. **Vider le cache Cloudflare** (si utilisé)
2. **Vérifier que .htaccess existe dans le dossier de production**
   ```bash
   ls -la /var/www/lengo360/.htaccess
   ```
3. **Vérifier mod_rewrite**
   ```bash
   sudo a2enmod rewrite
   sudo systemctl restart apache2
   ```
4. **Rebuilder et redéployer**
   ```bash
   npm run build
   cp public/.htaccess dist/.htaccess
   # Uploader dist/ vers le serveur
   ```
5. **Tester en navigation privée**

## Contact Support
Si le problème persiste après ces vérifications, contacter le support technique avec :
- URL exacte du lien problématique
- Capture d'écran de la console du navigateur (DevTools → Network)
- Configuration Apache du serveur
