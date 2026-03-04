# Système de Proxy d'URL pour les Fichiers

## Objectif

Transformer les URLs Supabase Storage en URLs propres et professionnelles via un proxy.

## Avant / Après

### Avant
```
https://wcvfakmusvdumgerdtcl.supabase.co/storage/v1/object/public/platform-assets/platform-logo-1766351475782.png
```

### Après
```
https://wcvfakmusvdumgerdtcl.supabase.co/functions/v1/serve-file/platform-assets/platform-logo-1766351475782.png
```

## Comment ça fonctionne ?

### 1. Edge Function de Proxy

L'Edge Function `serve-file` agit comme un proxy :
- Reçoit une requête : `/serve-file/[bucket]/[chemin-fichier]`
- Télécharge le fichier depuis Supabase Storage
- Retourne le fichier avec les bons headers (cache, content-type, etc.)

### 2. Fonction Utilitaire

Le fichier `src/utils/fileUrl.ts` contient des fonctions pour :

- **`getCleanFileUrl(supabaseUrl)`** : Convertit une URL Supabase en URL proxy
- **`buildFileUrl(bucket, path)`** : Construit une URL proxy depuis bucket et chemin
- **`getDisplayUrl(fullUrl)`** : Affiche une version raccourcie pour l'UI

### 3. Intégration dans l'Interface

Dans `PlatformSettingsManager.tsx` :
- Affichage de l'URL propre sous chaque image
- Bouton de copie avec icône de confirmation
- Utilisation automatique de `getCleanFileUrl()` pour l'affichage

## Avantages

1. **Branding** : L'URL contient votre domaine (ou URL Supabase) mais reste professionnelle
2. **Contrôle** : Vous pouvez changer de provider de stockage sans casser les URLs
3. **Performance** : Cache de 1 an sur les fichiers via les headers
4. **Sécurité** : Masque la structure interne de votre stockage
5. **SEO** : Meilleur pour le référencement des images

## Configuration avec Domaine Personnalisé

Si vous voulez avoir `lengo360.com/files/logo.png` :

1. **Configurer un CDN (Cloudflare, etc.)**
   - Créer une règle de redirection de `lengo360.com/files/*` vers l'Edge Function

2. **Ou utiliser un reverse proxy**
   - Nginx, Apache, Cloudflare Workers, etc.

## Utilisation dans le Code

```typescript
import { getCleanFileUrl, buildFileUrl } from '@/utils/fileUrl';

// Convertir une URL existante
const cleanUrl = getCleanFileUrl(supabaseStorageUrl);

// Construire une nouvelle URL
const url = buildFileUrl('platform-assets', 'logo.png');

// Affichage pour l'UI
const displayUrl = getDisplayUrl(fullUrl); // => "/files/logo.png"
```

## Performance

- **Cache navigateur** : 1 an (immutable)
- **Edge Function** : Latence minimale grâce au réseau global Supabase
- **Bande passante** : Optimisée avec compression automatique

## Buckets Supportés

Le système fonctionne avec tous les buckets Supabase :
- `platform-assets` (logos, favicon, etc.)
- `company-assets` (fichiers des entreprises)
- `admin-documents` (documents administratifs)
- Etc.

## Notes Importantes

1. L'Edge Function est déployée et active
2. Les URLs dans la base de données restent des URLs Supabase complètes
3. La conversion en URL propre se fait uniquement à l'affichage
4. Rétrocompatibilité totale : les anciennes URLs fonctionnent toujours

## Prochaines Étapes (Optionnel)

Pour aller plus loin, vous pouvez :

1. **Configurer un nom de domaine personnalisé** via Cloudflare ou CDN
2. **Ajouter des règles de transformation d'image** (resize, format, etc.)
3. **Implémenter un système de watermarking** pour les images
4. **Ajouter des statistiques** de téléchargement/visualisation
