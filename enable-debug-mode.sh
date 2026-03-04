#!/bin/bash

# Script pour activer le mode DEBUG (désactive détection IP et widgets)
# Utilisez ce script pour tester si le blocage Cloudflare vient de ces fonctionnalités

echo "🔧 Activation du mode DEBUG pour Cloudflare..."
echo ""

# Backup des fichiers originaux
echo "📦 Backup des fichiers originaux..."
cp src/hooks/useVisitorCurrency.ts src/hooks/useVisitorCurrency.BACKUP.ts
cp src/components/landing/Widgets.tsx src/components/landing/Widgets.BACKUP.tsx

# Remplacer par les versions debug
echo "🔄 Remplacement par les versions DEBUG..."
cp src/hooks/useVisitorCurrency.DEBUG.ts src/hooks/useVisitorCurrency.ts
cp src/components/landing/Widgets.DEBUG.tsx src/components/landing/Widgets.tsx

echo ""
echo "✅ Mode DEBUG activé !"
echo ""
echo "📝 Modifications appliquées :"
echo "   - Détection IP désactivée (devise forcée à GNF)"
echo "   - Widgets Tidio et Axeptio désactivés"
echo ""
echo "🚀 Prochaines étapes :"
echo "   1. npm run build"
echo "   2. Déployez sur votre serveur"
echo "   3. Testez en navigation privée"
echo ""
echo "📌 Pour restaurer les fichiers originaux :"
echo "   ./disable-debug-mode.sh"
echo ""
