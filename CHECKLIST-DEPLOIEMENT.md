# CHECKLIST DE DEPLOIEMENT - LENGO360

## ETAPE 1: PREPARATION LOCALE

- [ ] Ouvrir le terminal dans le dossier du projet
- [ ] Lancer le build de production:
  ```bash
  npm run build
  ```
- [ ] Vérifier qu'il n'y a pas d'erreurs dans le build
- [ ] Le dossier `dist/` est créé avec succès

## ETAPE 2: CONFIGURATION FICHIERS

- [ ] Ouvrir le fichier `.env`
- [ ] Vérifier les 3 variables obligatoires:
  ```env
  VITE_SUPABASE_URL=https://votre-projet.supabase.co
  VITE_SUPABASE_ANON_KEY=votre_clé_anon
  VITE_PUBLIC_URL=https://votre-domaine.com
  ```
- [ ] Remplacer `https://votre-domaine.com` par votre vrai domaine

## ETAPE 3: PREPARATION SERVEUR

- [ ] Se connecter au serveur via FTP/SFTP ou cPanel
- [ ] Créer un backup du site actuel (si existant)
- [ ] Vider le dossier public_html (ou www)

## ETAPE 4: UPLOAD FICHIERS

- [ ] Uploader TOUT le contenu du dossier `dist/` vers `public_html/`
- [ ] Uploader le fichier `.htaccess` à la racine de `public_html/`
- [ ] **NE PAS** uploader les dossiers: `node_modules/`, `src/`, `supabase/`

Structure finale sur le serveur:
```
public_html/
  ├── index.html
  ├── .htaccess
  ├── assets/
  │   ├── *.js
  │   ├── *.css
  │   └── ...
  └── autres fichiers du build
```

## ETAPE 5: VERIFICATION SERVEUR

- [ ] Vérifier permissions fichiers (644) et dossiers (755)
- [ ] Vérifier que `.htaccess` est bien présent à la racine
- [ ] Vérifier que le module `mod_rewrite` Apache est activé
- [ ] Vérifier que le module `mod_headers` Apache est activé

## ETAPE 6: SSL/HTTPS

- [ ] Installer certificat SSL (Let's Encrypt via cPanel)
- [ ] Vérifier que HTTPS fonctionne
- [ ] Vérifier redirection HTTP → HTTPS automatique

## ETAPE 7: DNS (SI NOUVEAU DOMAINE)

- [ ] Pointer le domaine vers l'IP du serveur
- [ ] Attendre propagation DNS (2-48h)
- [ ] Tester avec `ping votre-domaine.com`

## ETAPE 8: TESTS POST-DEPLOIEMENT

### Tests Basiques
- [ ] Ouvrir `https://votre-domaine.com` dans le navigateur
- [ ] La page d'accueil s'affiche correctement
- [ ] Pas d'erreurs dans la console (F12 → Console)
- [ ] Les images et styles se chargent bien

### Tests Fonctionnels
- [ ] Test inscription nouveau compte
- [ ] Test connexion avec compte créé
- [ ] Test création première entreprise
- [ ] Test navigation dans le dashboard
- [ ] Test création d'une facture ou devis
- [ ] Test responsive (mobile + tablet)

### Tests Portail Admin
- [ ] Ouvrir `https://votre-domaine.com` et cliquer "Portail Admin"
- [ ] Se connecter avec identifiants admin
- [ ] Vérifier accès au dashboard admin
- [ ] Vérifier statistiques s'affichent

## ETAPE 9: VERIFICATION SUPABASE

- [ ] Ouvrir dashboard Supabase
- [ ] Vérifier que les Edge Functions sont déployées (63 fonctions)
- [ ] Tester une fonction critique (ex: send-email)
- [ ] Vérifier logs Supabase pour erreurs

## ETAPE 10: MONITORING 24H

- [ ] Surveiller les logs serveur
- [ ] Surveiller les logs Supabase
- [ ] Vérifier aucune erreur critique
- [ ] Tester plusieurs fois par jour

---

## COMMANDES UTILES

### Build Local
```bash
# Build production
npm run build

# Vérifier variables env
npm run check-env

# Supprimer console.log
npm run remove-logs
```

### Vérifications Serveur (SSH)
```bash
# Vérifier permissions
ls -la

# Changer permissions fichiers
chmod 644 *.html *.css *.js

# Changer permissions dossiers
chmod 755 assets/

# Vérifier modules Apache
apachectl -M | grep rewrite
apachectl -M | grep headers
```

---

## ROLLBACK (EN CAS DE PROBLEME)

Si quelque chose ne fonctionne pas:

1. **Restaurer backup**:
   - Supprimer fichiers actuels
   - Restaurer fichiers du backup

2. **Vérifier logs**:
   - Console navigateur (F12)
   - Logs Apache (access.log, error.log)
   - Logs Supabase

3. **Problèmes courants**:
   - **Page blanche**: Vérifier `.htaccess` et `mod_rewrite`
   - **Erreur 500**: Vérifier permissions fichiers
   - **API erreurs**: Vérifier variables `.env` Supabase
   - **Pas de connexion DB**: Vérifier URL et clés Supabase

---

## CONTACT SUPPORT

En cas de problème technique:
- Documentation: `/RAPPORT-DEPLOIEMENT-PRODUCTION.md`
- Support hébergeur: Contacter support cPanel/serveur
- Support Supabase: dashboard.supabase.com

---

**IMPORTANT**: Faire une sauvegarde complète AVANT de déployer !

**Temps estimé total**: 30-60 minutes (hors propagation DNS)
