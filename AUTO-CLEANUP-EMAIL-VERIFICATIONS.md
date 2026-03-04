# Nettoyage Automatique des Email Verifications

## Vue d'ensemble

Un système de nettoyage automatique a été mis en place pour éviter l'accumulation d'entrées orphelines dans la table `email_verifications`.

## Système en place

### 1. Fonction de nettoyage automatique

**Fonction**: `cleanup_stale_email_verifications()`

**Critères de nettoyage**:
- Entrées en statut "pending" de plus de 5 minutes
- Entrées vérifiées mais jamais converties en compte (plus de 30 secondes après vérification)
- Entrées avec `expires_at` dépassé

### 2. Tâche planifiée (Cron Job)

**Nom**: `cleanup-email-verifications`
**Fréquence**: Toutes les minutes (`*/1 * * * *`)
**Action**: Exécute automatiquement `cleanup_stale_email_verifications()`

### 3. Trigger avant insertion

**Trigger**: `trigger_cleanup_email_verifications`
**Type**: BEFORE INSERT
**Action**: Nettoie automatiquement les anciennes entrées du même email avant d'en créer une nouvelle

## Avantages

1. **Prévention des doublons**: Impossible d'avoir plusieurs entrées actives pour le même email
2. **Nettoyage continu**: Les entrées orphelines sont automatiquement supprimées
3. **Performance**: Évite l'accumulation de données inutiles
4. **Fiabilité**: Double protection (cron + trigger)

## Vérification

Pour vérifier le bon fonctionnement:

```sql
-- Vérifier les tâches cron
SELECT jobid, schedule, command, active
FROM cron.job
WHERE jobname = 'cleanup-email-verifications';

-- Vérifier le nombre d'entrées
SELECT COUNT(*) as total_entries
FROM email_verifications;

-- Exécuter manuellement le nettoyage
SELECT cleanup_stale_email_verifications();
```

## Délais configurés

| Action | Délai |
|--------|-------|
| Expiration OTP | 2 minutes |
| Nettoyage entrées vérifiées non utilisées | 30 secondes |
| Nettoyage entrées pending | 5 minutes |
| Fréquence cron | 1 minute |

## Migrations associées

- `create_auto_cleanup_email_verifications.sql`
- `add_auto_cleanup_trigger_email_verifications.sql`
