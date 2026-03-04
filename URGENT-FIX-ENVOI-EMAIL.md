# 🔴 URGENT : L'envoi d'email tourne à l'infini

## 🔍 Diagnostic

D'après les logs de la console :
```
📤 Envoi vers l'edge function...
📦 Payload: {...}
```

Le code **s'arrête là** et ne reçoit jamais de réponse = **L'edge function `send-email` n'est PAS déployée**

## ✅ Solution Rapide (2 minutes)

### **Option 1 : Script automatique (Recommandé)**

#### Sur Linux/Mac :
```bash
./deploy-send-email-function.sh
```

#### Sur Windows :
```bash
deploy-send-email-function.bat
```

Le script va :
1. Vérifier que Supabase CLI est installé
2. Vous connecter à Supabase (si nécessaire)
3. Déployer automatiquement l'edge function

---

### **Option 2 : Manuel (si le script ne fonctionne pas)**

#### Étape 1 : Installer Supabase CLI (si pas déjà fait)
```bash
npm install -g supabase
```

#### Étape 2 : Se connecter à Supabase
```bash
supabase login
```

#### Étape 3 : Lier votre projet
```bash
supabase link --project-ref VOTRE_PROJECT_REF
```

Pour trouver votre `PROJECT_REF` :
1. Allez sur https://supabase.com/dashboard
2. Ouvrez votre projet
3. Allez dans **Settings** > **General**
4. Copiez le **Reference ID**

Ou listez vos projets :
```bash
supabase projects list
```

#### Étape 4 : Déployer l'edge function
```bash
supabase functions deploy send-email --no-verify-jwt
```

---

## 🧪 Vérifier que ça marche

### **Test 1 : Fichier HTML de test**

1. Ouvrez le fichier `test-edge-function.html` dans votre navigateur
2. Renseignez :
   - **Supabase URL** : `https://wcvfakmusvdumgerdtcl.supabase.co`
   - **Anon Key** : (votre clé de `.env`)
   - **Company ID** : `4d9ec866-cf4f-49e4-8373-bba431e921cb` (d'après les logs)
3. Cliquez sur **"1. Ping l'Edge Function"**
4. Vous devriez voir : ✅ "L'edge function est DÉPLOYÉE et accessible"

### **Test 2 : Dans l'application**

1. **Rechargez** votre application (F5)
2. Allez sur un bon de commande
3. **Ouvrez la console** (F12)
4. Cliquez sur **"Envoyer par email"**
5. Vous devriez voir :
```
📤 Envoi vers l'edge function...
📨 Réponse status: 200
✅ Email envoyé avec succès!
```

---

## ❓ Pourquoi ce problème ?

Les **Edge Functions Supabase** doivent être **déployées manuellement**. Elles ne sont pas déployées automatiquement avec le code de l'application.

C'est comme avoir le code d'une API mais ne jamais la démarrer sur un serveur.

---

## 🚨 Si ça ne marche toujours pas

### 1. Vérifiez que l'edge function est bien déployée
```bash
supabase functions list
```

Vous devriez voir `send-email` dans la liste.

### 2. Vérifiez les logs de l'edge function
Sur https://supabase.com/dashboard :
1. Allez dans **Edge Functions**
2. Cliquez sur `send-email`
3. Regardez les **Logs** pour voir s'il y a des erreurs

### 3. Testez votre configuration Elastic Email

D'après vos logs, vous utilisez **Elastic Email** (`elastic_email`).

Vérifiez dans **Paramètres > Email** :
- ✅ La clé API Elastic Email est correcte
- ✅ Le fournisseur actif est bien "Elastic Email"
- ✅ L'email expéditeur est renseigné

### 4. Testez avec un email simple

Essayez d'abord d'envoyer un email de test depuis **Paramètres > Email** avec le bouton **"Tester la connexion"**.

Si ça ne marche pas là non plus, c'est un problème de configuration Elastic Email, pas de déploiement.

---

## 📞 Support

Si le problème persiste après avoir déployé l'edge function :

1. **Partagez les logs complets** de la console (F12)
2. **Partagez les logs de l'edge function** depuis Supabase Dashboard
3. **Vérifiez votre configuration Elastic Email** dans Paramètres > Email

---

## 💡 Résumé

**Problème** : L'edge function `send-email` n'est pas déployée
**Solution** : Exécuter `./deploy-send-email-function.sh`
**Durée** : 2 minutes

**C'est tout !** 🎉
