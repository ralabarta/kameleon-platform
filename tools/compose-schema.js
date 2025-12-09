#!/usr/bin/env node

/**
 * Prisma Schema Composer
 *
 * This tool merges Prisma schema fragments from different modules
 * into a single schema file for a specific client application.
 *
 * Usage:
 *   node tools/compose-schema.js [target-prisma-dir]
 *
 * Example:
 *   node tools/compose-schema.js apps/cliente-x/api/prisma
 */

const fs = require('fs');
const path = require('path');
const { glob } = require('glob');

const DEFAULT_TARGET = 'apps/cliente-x/api/prisma';

async function main() {
  const targetDir = process.argv[2] || DEFAULT_TARGET;
  const targetSchemaPath = path.join(process.cwd(), targetDir, 'schema.prisma');

  console.log(`🔧 Composing Prisma schema for: ${targetDir}`);

  // Find all .prisma files in packages
  const prismaFiles = await glob('packages/**/prisma/*.prisma', {
    cwd: process.cwd(),
    absolute: true,
  });

  if (prismaFiles.length === 0) {
    console.log('⚠️  No Prisma schema fragments found in packages/');
    return;
  }

  console.log(`📦 Found ${prismaFiles.length} schema fragment(s)`);

  // Read base schema header
  const header = `// ============================================
// AUTO-GENERATED SCHEMA - DO NOT EDIT DIRECTLY
// Generated at: ${new Date().toISOString()}
// Compose command: pnpm db:compose
// ============================================

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

`;

  // Read and merge all fragments
  const fragments = [];
  for (const file of prismaFiles) {
    const moduleName = path.basename(path.dirname(path.dirname(file)));
    const content = fs.readFileSync(file, 'utf-8');

    // Skip generator and datasource blocks in fragments
    const cleanedContent = content
      .replace(/generator\s+\w+\s*\{[\s\S]*?\}/g, '')
      .replace(/datasource\s+\w+\s*\{[\s\S]*?\}/g, '')
      .trim();

    if (cleanedContent) {
      fragments.push(`// --- Module: ${moduleName} ---\n${cleanedContent}`);
      console.log(`  ✓ ${moduleName} (${path.basename(file)})`);
    }
  }

  // Compose final schema
  const finalSchema = header + fragments.join('\n\n') + '\n';

  // Ensure target directory exists
  fs.mkdirSync(path.dirname(targetSchemaPath), { recursive: true });

  // Write composed schema
  fs.writeFileSync(targetSchemaPath, finalSchema);

  console.log(`\n✅ Schema composed successfully: ${targetSchemaPath}`);
  console.log('   Run `npx prisma generate` to generate the client.');
}

main().catch((error) => {
  console.error('❌ Error composing schema:', error);
  process.exit(1);
});
