/**
 * Repair Admin Permissions Script
 *
 * This script fixes all tenants where the Admin role doesn't have
 * platform permissions assigned. Run this once to fix existing data.
 *
 * Usage: npx ts-node packages/db/prisma/repair-admin-permissions.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔧 Starting Admin permissions repair...\n');

  // Get all platform permissions
  const platformPermissions = await prisma.permission.findMany({
    where: {
      module: 'platform',
    },
  });

  console.log(`📋 Found ${platformPermissions.length} platform permissions\n`);

  // Get all tenants
  const tenants = await prisma.tenant.findMany({
    select: { id: true, name: true, slug: true },
  });

  console.log(`🏢 Found ${tenants.length} tenants to check\n`);

  let repairedCount = 0;
  let alreadyValidCount = 0;
  let failedCount = 0;

  for (const tenant of tenants) {
    try {
      // Find Admin role for this tenant
      const adminRole = await prisma.role.findFirst({
        where: {
          tenantId: tenant.id,
          name: 'Admin',
        },
        include: {
          rolePermissions: true,
        },
      });

      if (!adminRole) {
        console.log(`⚠️  ${tenant.slug}: No Admin role found, creating one...`);
        
        // Create Admin role
        const newAdminRole = await prisma.role.create({
          data: {
            tenantId: tenant.id,
            name: 'Admin',
            description: 'Tenant administrator with full permissions',
            isSystem: true,
          },
        });

        // Assign all platform permissions
        await prisma.rolePermission.createMany({
          data: platformPermissions.map((permission) => ({
            roleId: newAdminRole.id,
            permissionId: permission.id,
            scope: 'all' as const,
          })),
          skipDuplicates: true,
        });

        console.log(`✅ ${tenant.slug}: Created Admin role with ${platformPermissions.length} permissions`);
        repairedCount++;
        continue;
      }

      // Check which permissions are missing
      const existingPermissionIds = new Set(
        adminRole.rolePermissions.map((rp) => rp.permissionId)
      );

      const missingPermissions = platformPermissions.filter(
        (p) => !existingPermissionIds.has(p.id)
      );

      if (missingPermissions.length === 0) {
        console.log(`✅ ${tenant.slug}: Admin role already has all ${platformPermissions.length} permissions`);
        alreadyValidCount++;
        continue;
      }

      // Assign missing permissions
      await prisma.rolePermission.createMany({
        data: missingPermissions.map((permission) => ({
          roleId: adminRole.id,
          permissionId: permission.id,
          scope: 'all' as const,
        })),
        skipDuplicates: true,
      });

      console.log(`🔧 ${tenant.slug}: Added ${missingPermissions.length} missing permissions to Admin role`);
      repairedCount++;
    } catch (error) {
      console.error(`❌ ${tenant.slug}: Error - ${error instanceof Error ? error.message : 'Unknown'}`);
      failedCount++;
    }
  }

  console.log('\n' + '='.repeat(50));
  console.log('📊 SUMMARY');
  console.log('='.repeat(50));
  console.log(`   Total tenants: ${tenants.length}`);
  console.log(`   ✅ Already valid: ${alreadyValidCount}`);
  console.log(`   🔧 Repaired: ${repairedCount}`);
  console.log(`   ❌ Failed: ${failedCount}`);
  console.log('='.repeat(50));
  console.log('\n✨ Done! Please restart the API server to clear permission cache.');
}

main()
  .catch((e) => {
    console.error('❌ Fatal error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
