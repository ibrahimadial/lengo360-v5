#!/usr/bin/env node

/**
 * Script pour supprimer tous les console.log des Edge Functions
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

const EDGE_FUNCTIONS_DIR = './supabase/functions';

// Patterns à supprimer (console.log et console.debug uniquement, pas warn/error)
const DEBUG_PATTERNS = [
  /console\.log\([^)]*\);?\s*\n?/g,
  /console\.debug\([^)]*\);?\s*\n?/g,
];

let filesModified = 0;

function processFile(filePath) {
  try {
    let content = readFileSync(filePath, 'utf8');
    let modified = false;
    let originalContent = content;

    // Supprimer les console.log et console.debug
    for (const pattern of DEBUG_PATTERNS) {
      if (pattern.test(content)) {
        content = content.replace(pattern, '');
        modified = true;
      }
    }

    if (modified) {
      writeFileSync(filePath, content, 'utf8');
      console.log(`✓ Logs supprimés: ${filePath}`);
      filesModified++;
    }
  } catch (error) {
    console.error(`✗ Erreur lors du traitement de ${filePath}:`, error.message);
  }
}

function walkDirectory(dir) {
  const files = readdirSync(dir);

  for (const file of files) {
    const filePath = join(dir, file);
    const stat = statSync(filePath);

    if (stat.isDirectory()) {
      walkDirectory(filePath);
    } else if (file.endsWith('.ts') || file.endsWith('.tsx')) {
      processFile(filePath);
    }
  }
}

console.log('🧹 Suppression de tous les console.log dans les Edge Functions...\n');

walkDirectory(EDGE_FUNCTIONS_DIR);

console.log(`\n✅ ${filesModified} fichiers modifiés`);
