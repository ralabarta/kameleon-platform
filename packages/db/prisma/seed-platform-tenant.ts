/**
 * Seed Platform Tenant
 *
 * Creates a special tenant for SuperAdmin platform-level audit logs.
 * This tenant has a fixed UUID: 00000000-0000-0000-0000-000000000000
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const PLATFORM_TENANT_ID = '00000000-0000-0000-0000-000000000000';

async function main() {
  console.log('🔧 Checking for Platform tenant...');

  // Check if platform tenant already exists
  const existing = await prisma.tenant.findUnique({
    where: { id: PLATFORM_TENANT_ID },
  });

  if (existing) {
    console.log('✅ Platform tenant already exists');
    return;
  }

  // Create platform tenant
  await prisma.tenant.create({
    data: {
      id: PLATFORM_TENANT_ID,
      slug: 'platform',
      name: 'Platform (SuperAdmin)',
      mfaRequired: false,
      mfaEnforced: false,
    },
  });

  console.log('✅ Platform tenant created successfully');
  console.log(`   ID: ${PLATFORM_TENANT_ID}`);
  console.log(`   Slug: platform`);
  console.log(`   Name: Platform (SuperAdmin)`);
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
