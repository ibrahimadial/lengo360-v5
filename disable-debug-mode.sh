#!/bin/bash

# Script pour désactiver le mode DEBUG et restaurer les fichiers originaux

echo "🔧 Désactivation du mode DEBUG..."
echo ""

# Vérifier que les backups existent
if [ ! -f "src/hooks/useVisitorCurrency.BACKUP.ts" ]; then
    echo "❌ Erreur : Fichier backup useVisitorCurrency.BACKUP.ts introuvable"
    echo "   Le mode debug n'a peut-être jamais été activé."
    exit 1
fi

if [ ! -f "src/components/landing/Widgets.BACKUP.tsx" ]; then
    echo "❌ Erreur : Fichier backup Widgets.BACKUP.tsx introuvable"
    echo "   Le mode debug n'a peut-être jamais été activé."
    exit 1
fi

# Restaurer les fichiers originaux
echo "📦 Restauration des fichiers originaux..."
cp src/hooks/useVisitorCurrency.BACKUP.ts src/hooks/useVisitorCurrency.ts
cp src/components/landing/Widgets.BACKUP.tsx src/components/landing/Widgets.tsx

# Supprimer les backups
echo "🗑️  Suppression des backups..."
rm src/hooks/useVisitorCurrency.BACKUP.ts
rm src/components/landing/Widgets.BACKUP.tsx

echo ""
echo "✅ Mode DEBUG désactivé !"
echo ""
echo "📝 Modifications appliquées :"
echo "   - Détection IP restaurée"
echo "   - Widgets Tidio et Axeptio restaurés"
echo ""
echo "🚀 Prochaines étapes :"
echo "   1. npm run build"
echo "   2. Déployez sur votre serveur"
echo ""
