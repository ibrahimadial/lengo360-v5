# DEPLOIEMENT RAPIDE - LENGO360

## EN 5 MINUTES

### 1. BUILD LOCAL (2 min)
```bash
npm run build
```

### 2. UPLOAD SERVEUR (2 min)
**Uploader via FTP/cPanel:**
- Tout le contenu de `dist/` → `public_html/`
- `.htaccess` → `public_html/.htaccess`

### 3. VERIFICATION (1 min)
- Ouvrir `https://votre-domaine.com`
- Tester connexion
- Vérifier console (F12) : pas d'erreurs

---

## CONFIGURATION REQUISE

### Fichier .env
```env
VITE_SUPABASE_URL=https://votre-projet.supabase.co
VITE_SUPABASE_ANON_KEY=votre_clé_anon
VITE_PUBLIC_URL=https://votre-domaine.com
```

### Serveur Apache
- `mod_rewrite` activé
- `mod_headers` activé
- SSL/HTTPS configuré

---

## FICHIERS A UPLOADER

### OUI (Uploader)
- `dist/` (tout le contenu)
- `.htaccess`

### NON (Ne pas uploader)
- `node_modules/`
- `src/`
- `supabase/`
- `.env`
- `.git/`
- Fichiers `*.md`

---

## STRUCTURE FINALE SERVEUR

```
public_html/
  ├── index.html
  ├── .htaccess
  └── assets/
      ├── *.js
      ├── *.css
      └── images
```

---

## TESTS POST-DEPLOIEMENT

- [ ] Site accessible en HTTPS
- [ ] Page d'accueil s'affiche
- [ ] Inscription fonctionne
- [ ] Connexion fonctionne
- [ ] Dashboard accessible
- [ ] Pas d'erreurs console

---

## SI PROBLEME

### Page blanche
- Vérifier `.htaccess` présent
- Vérifier `mod_rewrite` activé

### Erreur 500
- Vérifier permissions (644 fichiers, 755 dossiers)
- Vérifier logs serveur

### Erreur API
- Vérifier configuration Supabase
- Vérifier Edge Functions déployées

---

## DOCUMENTS COMPLETS

- `RAPPORT-DEPLOIEMENT-PRODUCTION.md` - Audit complet
- `CHECKLIST-DEPLOIEMENT.md` - Checklist détaillée
- `pre-deploy-check.sh` - Script vérification

---

## COMMANDES UTILES

```bash
# Vérifier avant déploiement
./pre-deploy-check.sh

# Build production
npm run build

# Vérifier variables
npm run check-env
```

---

**Statut**: ✅ PRET POUR PRODUCTION

**Sécurité**: ✅ OPTIMALE

**Performance**: ✅ OPTIMISEE

---

**Temps estimé total**: 5-10 minutes (hors upload FTP)
