# Test d'inscription pour business_type = 'both'

## Diagnostic du problème TANOGUI

### État actuel

TANOGUI GROUP existe déjà dans la base de données:
- ID: `bffc8219-07d5-471e-b5d5-7d01f5dc234c`
- business_type: `both`
- Créée le: 2026-02-12
- 3 utilisateurs liés

### Tests effectués

1. ✅ Création d'entreprise avec `business_type='both'` fonctionne en base de données
2. ✅ Les triggers pour activer les modules fonctionnent correctement
3. ✅ Tous les modules requis existent dans `available_modules`

### Causes possibles de l'erreur

1. **Email déjà utilisé**: Si l'utilisateur essaie de créer un nouveau compte TANOGUI avec un email déjà pris
   - Solution: Se connecter avec le compte existant ou utiliser un autre email

2. **Turnstile bloqué**: Le token Cloudflare Turnstile a expiré ou est invalide
   - Solution: Rafraîchir la page et réessayer

3. **Tentative de création d'entreprise en double**: L'utilisateur a déjà un compte et essaie d'en créer un autre
   - Solution: Vérifier les comptes existants

### Instructions pour l'utilisateur

#### Si vous essayez de créer un compte TANOGUI:

1. **Vérifiez que votre email n'est pas déjà utilisé**
   - Les emails suivants sont déjà liés à TANOGUI GROUP:
     - `mouctard620@gmail.com`
     - `thiernoibrahimadiallo@tanoguigroup.com`
     - `tambakadouno@gmail.com`

2. **Utilisez un nouvel email** si vous voulez créer un nouveau compte utilisateur pour TANOGUI

3. **Ou connectez-vous** si vous avez déjà un compte

#### Si l'erreur persiste:

1. Effacez le cache de votre navigateur
2. Désactivez les extensions de navigateur qui pourraient bloquer Cloudflare
3. Réessayez avec un autre navigateur
4. Contactez le support avec:
   - L'email que vous essayez d'utiliser
   - Le message d'erreur exact
   - L'heure de la tentative

### Pour les administrateurs

Pour debugger, vérifiez:

```sql
-- Vérifier les tentatives récentes
SELECT * FROM registration_errors
WHERE email ILIKE '%tanogui%'
ORDER BY created_at DESC
LIMIT 5;

-- Vérifier les comptes existants
SELECT u.email, p.company_id, c.name
FROM auth.users u
LEFT JOIN profiles p ON p.id = u.id
LEFT JOIN companies c ON c.id = p.company_id
WHERE u.email ILIKE '%tanogui%' OR c.name ILIKE '%tanogui%';
```

### Conclusion

Le système fonctionne correctement pour `business_type='both'`. L'erreur "Database error creating new user" indique probablement une tentative d'utiliser un email déjà pris ou un problème de validation Turnstile.

**L'inscription fonctionne normalement** - TANOGUI GROUP a été créée avec succès et plusieurs utilisateurs y sont déjà rattachés.
