# ✅ VÉRIFICATION POST-DÉPLOIEMENT

## 🎯 Objectif

Checklist complète pour vérifier que le fix Cloudflare fonctionne correctement après déploiement.

---

## ⏱️ TIMING

**Quand vérifier** : Immédiatement après avoir :
1. Uploadé les fichiers sur le serveur
2. Purgé le cache Cloudflare
3. Attendu 2-3 minutes

**Durée estimée** : 10-15 minutes

---

## 🧪 TESTS À EFFECTUER

### ✅ Test 1 : Accès Base (CRITIQUE)

**Objectif** : Vérifier que le site n'est plus bloqué

**Procédure** :
1. Ouvrir une fenêtre de **navigation privée**
2. Vider le cache navigateur (Ctrl+Shift+Del)
3. Accéder à : https://lengo360.com
4. Attendre le chargement complet (3-5 secondes)

**Résultat attendu** :
- ✅ Page d'accueil s'affiche normalement
- ✅ Aucun message "Sorry, you have been blocked"
- ✅ Contenu visible et interactif

**Si échec** :
- Vérifier que le cache Cloudflare est bien purgé
- Attendre 2-3 minutes supplémentaires
- Tester avec un VPN (autre IP)
- Consulter `URGENT-DEBLOQUER-SITE.md`

---

### ✅ Test 2 : Widget Axeptio (IMPORTANT)

**Objectif** : Vérifier que le bandeau cookies s'affiche

**Procédure** :
1. Sur lengo360.com (navigation privée)
2. Attendre 1-2 secondes après le chargement
3. Observer le bas ou le coin de l'écran

**Résultat attendu** :
- ✅ Bandeau Axeptio apparaît (gestion cookies)
- ✅ Options "Accepter" / "Personnaliser" visibles
- ✅ Logo Axeptio présent

**Si échec** :
- Attendre 5 secondes complètes
- Vérifier Console navigateur (F12) : Erreurs ?
- Vérifier que JavaScript est activé
- Désactiver bloqueur de publicité

---

### ✅ Test 3 : Widget Tidio (IMPORTANT)

**Objectif** : Vérifier que le chat support est disponible

**Procédure** :
1. Sur lengo360.com (navigation privée)
2. Attendre 2-3 secondes après le chargement
3. Observer le coin inférieur droit

**Résultat attendu** :
- ✅ Bulle de chat Tidio apparaît
- ✅ Message de bienvenue visible
- ✅ Peut ouvrir le chat (test optionnel)

**Si échec** :
- Attendre 5 secondes complètes
- Vérifier Console navigateur (F12) : Erreurs ?
- Tester sur autre page (/about, /contact)

---

### ✅ Test 4 : Navigation Multi-Pages

**Objectif** : Vérifier l'accès à toutes les pages

**Procédure** :
1. Depuis lengo360.com
2. Cliquer sur chaque lien du menu :
   - À propos
   - Services
   - Tarifs
   - Blog
   - Contact

**Résultat attendu** :
- ✅ Toutes les pages s'affichent
- ✅ Aucun blocage Cloudflare
- ✅ Widgets présents sur chaque page

**Si échec** :
- Noter quelle page bloque
- Vérifier .htaccess (règles de réécriture)
- Vérifier que tous les fichiers sont uploadés

---

### ✅ Test 5 : Multi-Navigateurs

**Objectif** : Compatibilité cross-browser

**Procédure** :
1. Tester sur différents navigateurs :
   - Chrome (navigation privée)
   - Firefox (navigation privée)
   - Safari (navigation privée)
   - Edge (navigation privée)

**Résultat attendu** :
- ✅ Fonctionne sur tous les navigateurs
- ✅ Widgets chargés partout
- ✅ Aucun blocage

**Si échec** :
- Noter quel navigateur échoue
- Vérifier Console de ce navigateur
- Problème spécifique au navigateur ou général ?

---

### ✅ Test 6 : Mobile

**Objectif** : Vérifier l'accès mobile

**Procédure** :
1. Sur smartphone :
   - Android : Chrome
   - iOS : Safari
2. Accéder à lengo360.com
3. Vérifier widgets et navigation

**Résultat attendu** :
- ✅ Page responsive et fonctionnelle
- ✅ Widgets adaptés au mobile
- ✅ Navigation fluide

**Si échec** :
- Vérifier viewport meta tag
- Tester sur autre appareil
- Vérifier responsive CSS

---

### ✅ Test 7 : Dashboard Cloudflare

**Objectif** : Vérifier les métriques Cloudflare

**Procédure** :
1. Connexion : https://dash.cloudflare.com
2. Sélectionner lengo360.com
3. Aller dans **Analytics → Traffic**
4. Regarder les dernières 30 minutes

**Résultat attendu** :
- ✅ Requêtes visibles dans le graphique
- ✅ Taux de réussite > 95%
- ✅ Peu ou pas de "Challenges" ou "Blocks"

**Si échec** :
- Taux de blocage > 5% : Ajuster Security Level
- Aller dans Security → Events pour détails
- Identifier Ray ID des blocages

---

### ✅ Test 8 : Console Navigateur

**Objectif** : Vérifier l'absence d'erreurs

**Procédure** :
1. Sur lengo360.com
2. Ouvrir Console (F12 → Console)
3. Recharger la page
4. Observer les messages

**Résultat attendu** :
- ✅ Aucune erreur rouge
- ✅ Éventuellement warnings jaunes (acceptable)
- ✅ Pas d'erreur réseau (Failed to fetch)

**Si échec** :
- Noter les erreurs exactes
- Erreurs CSP ? Vérifier .htaccess
- Erreurs CORS ? Vérifier Edge Functions
- Erreurs 404 ? Vérifier fichiers manquants

---

### ✅ Test 9 : Performance (Network)

**Objectif** : Vérifier le chargement progressif

**Procédure** :
1. F12 → Onglet Network
2. Recharger la page
3. Observer le timing des requêtes

**Résultat attendu** :
- ✅ Fichiers HTML/CSS/JS chargés d'abord
- ✅ Axeptio après ~1s
- ✅ Tidio après ~2s
- ✅ Analytics après ~3s
- ✅ Requêtes espacées (pas de burst)

**Si échec** :
- Si tout charge en même temps : Build non déployé
- Vérifier version des fichiers JS
- Forcer cache reload (Ctrl+Shift+R)

---

### ✅ Test 10 : Analytics (Optionnel mais Recommandé)

**Objectif** : Vérifier que Google Analytics enregistre

**Procédure** :
1. Connexion : Google Analytics (si configuré)
2. Temps réel → Aperçu
3. Accéder à lengo360.com dans autre onglet
4. Vérifier qu'une visite apparaît

**Résultat attendu** :
- ✅ Visite enregistrée dans les 30 secondes
- ✅ Page vue comptabilisée

**Si échec** :
- Vérifier que GA ID est configuré dans Supabase
- Attendre 60 secondes (délai de propagation)
- Vérifier Console : Erreur gtag ?

---

## 📊 TABLEAU DE VÉRIFICATION

| Test | Statut | Notes |
|------|--------|-------|
| 1. Accès base | ⬜ | |
| 2. Widget Axeptio | ⬜ | |
| 3. Widget Tidio | ⬜ | |
| 4. Navigation multi-pages | ⬜ | |
| 5. Multi-navigateurs | ⬜ | |
| 6. Mobile | ⬜ | |
| 7. Dashboard Cloudflare | ⬜ | |
| 8. Console navigateur | ⬜ | |
| 9. Performance Network | ⬜ | |
| 10. Analytics | ⬜ | |

**Légende** :
- ✅ = Succès
- ⚠️ = Avertissement mineur
- ❌ = Échec (action requise)

---

## 🔍 DIAGNOSTIC RAPIDE

### Si Tout Fonctionne

**Félicitations !** 🎉

Prochaines étapes :
1. Monitoring pendant 24h
2. Vérifier métriques Cloudflare quotidiennes
3. Collecter feedback utilisateurs

### Si Blocage Persiste

**Actions immédiates** :

1. **Vérifier cache Cloudflare**
   ```
   Dashboard → Caching → Purge Everything
   Attendre 3-5 minutes
   ```

2. **Vérifier fichiers déployés**
   ```
   Comparer checksums fichiers locaux vs serveur
   Réuploader si différents
   ```

3. **Ajuster Security Level**
   ```
   Dashboard → Security → Settings
   Security Level → Medium (ou Low temporairement)
   ```

4. **Whitelist votre IP**
   ```
   Dashboard → Security → WAF → IP Access Rules
   Ajouter votre IP en "Allow"
   ```

### Si Widgets Manquants

**Causes possibles** :

1. **Bloqueur de pub actif**
   - Désactiver AdBlock, uBlock, etc.
   - Tester en navigation privée sans extensions

2. **JavaScript désactivé**
   - Vérifier paramètres navigateur
   - Autoriser JavaScript pour lengo360.com

3. **Délai insuffisant**
   - Attendre 5 secondes complètes
   - Recharger la page

4. **Erreur de build**
   - Vérifier Console (F12)
   - Rebuild et redéployer si nécessaire

### Si Performance Dégradée

**Actions** :

1. Vérifier Network tab : Fichiers trop lourds ?
2. Vérifier cache navigateur : Activé ?
3. Vérifier Cloudflare : Cache activé ?
4. Optimiser images si nécessaire

---

## 📈 MÉTRIQUES À SURVEILLER (24h)

### Dashboard Cloudflare

**À vérifier quotidiennement** :

```
Analytics → Traffic
- Total requests : En hausse ✅
- Cached requests : > 70% ✅
- Uncached requests : < 30% ✅

Security → Overview
- Threats blocked : < 1% ✅
- Total challenges : < 5% ✅
```

### Google Analytics (si configuré)

```
Temps réel → Aperçu
- Visiteurs actifs : Normal ✅
- Pages vues : Normal ✅

Acquisition
- Trafic sources : Stable ✅
- Bounce rate : < 70% ✅
```

---

## 🚨 SEUILS D'ALERTE

### Critiques (Action Immédiate)

- ❌ Taux de blocage Cloudflare > 10%
- ❌ Aucune visite enregistrée (Analytics)
- ❌ Erreurs 500 répétées
- ❌ Site inaccessible > 5 minutes

### Avertissements (Surveillance)

- ⚠️ Taux de blocage 1-10%
- ⚠️ Widgets ne chargent pas > 10s
- ⚠️ Performance dégradée (> 3s TTI)
- ⚠️ Erreurs sporadiques Console

---

## 📞 ESCALADE

### Niveau 1 : Auto-Diagnostic

- Consulter ce guide
- Vérifier `FIX-CLOUDFLARE-GLOBAL-USERS.md`
- Tester solutions proposées

### Niveau 2 : Ajustements Config

- Ajuster Security Level Cloudflare
- Purger cache
- Whitelist IP si nécessaire

### Niveau 3 : Support Cloudflare

- Si problème persiste après 6h
- Avec Ray ID du blocage
- Logs et screenshots

---

## ✅ VALIDATION FINALE

**Le déploiement est considéré RÉUSSI si** :

- ✅ 9/10 tests passent (minimum)
- ✅ Aucun blocage Cloudflare
- ✅ Widgets fonctionnels
- ✅ Analytics enregistrent
- ✅ Performance acceptable (< 3s TTI)
- ✅ Aucune erreur critique Console

**Si OUI** → Déploiement validé ✅

**Si NON** → Consulter section Diagnostic ci-dessus

---

## 📝 RAPPORT DE VÉRIFICATION

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
RAPPORT DE VÉRIFICATION POST-DÉPLOIEMENT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Date : _______________
Heure : _______________
Vérificateur : _______________

Tests Effectués :
- Accès base           : ⬜
- Widget Axeptio       : ⬜
- Widget Tidio         : ⬜
- Navigation           : ⬜
- Multi-navigateurs    : ⬜
- Mobile               : ⬜
- Dashboard CF         : ⬜
- Console              : ⬜
- Performance          : ⬜
- Analytics            : ⬜

Score : ___/10

Problèmes Rencontrés :
_________________________________________________
_________________________________________________
_________________________________________________

Actions Correctives :
_________________________________________________
_________________________________________________
_________________________________________________

Validation : ⬜ OUI  ⬜ NON

Signature : _______________
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

**Temps estimé de vérification complète** : 10-15 minutes

**Fréquence recommandée** :
- Immédiatement après déploiement
- 1h après
- 24h après
- 1 semaine après

**Date** : 4 février 2026
