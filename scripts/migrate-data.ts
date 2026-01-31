/**
 * Data Migration Script
 *
 * Migrates existing data to new schema:
 * 1. Subscriptions: planKey → planId
 * 2. User Preferences: Create defaults for existing users
 * 3. Tenant Settings: Create defaults for existing tenants
 *
 * This is a zero-downtime migration script that can be run on production.
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔄 Starting data migration...\n');

  // Phase 1: Migrate subscriptions to planId
  await migrateSubscriptionsToPlanId();

  // Phase 2: Create user preferences for existing users
  await createDefaultUserPreferences();

  // Phase 3: Create tenant settings for existing tenants
  await createDefaultTenantSettings();

  console.log('\n✅ Data migration completed successfully!');
}

/**
 * Phase 1: Migrate Subscription.planKey → Subscription.planId
 *
 * Strategy:
 * - Find all subscriptions where planId is null
 * - Look up corresponding SubscriptionPlan by key
 * - Update subscription.planId
 *
 * Backward compatibility: planKey is kept for fallback
 */
async function migrateSubscriptionsToPlanId() {
  console.log('📦 Phase 1: Migrating subscriptions to planId...');

  const subscriptionsToMigrate = await prisma.subscription.findMany({
    where: { planId: null },
    select: { id: true, planKey: true },
  });

  if (subscriptionsToMigrate.length === 0) {
    console.log('  ℹ️  No subscriptions to migrate (all already have planId)');
    return;
  }

  console.log(`  Found ${subscriptionsToMigrate.length} subscriptions to migrate`);

  let migrated = 0;
  let skipped = 0;

  for (const sub of subscriptionsToMigrate) {
    if (!sub.planKey) {
      console.log(`  ⚠️  Subscription ${sub.id} has no planKey, skipping`);
      skipped++;
      continue;
    }

    // Look up plan by key
    const plan = await prisma.subscriptionPlan.findUnique({
      where: { key: sub.planKey },
      select: { id: true, name: true },
    });

    if (!plan) {
      console.log(`  ⚠️  No plan found for key "${sub.planKey}", skipping subscription ${sub.id}`);
      skipped++;
      continue;
    }

    // Update subscription
    await prisma.subscription.update({
      where: { id: sub.id },
      data: { planId: plan.id },
    });

    migrated++;
    console.log(`  ✓ Migrated subscription ${sub.id}: ${sub.planKey} → ${plan.name}`);
  }

  console.log(`  📊 Migration complete: ${migrated} migrated, ${skipped} skipped\n`);
}

/**
 * Phase 2: Create UserPreferences for existing users
 *
 * Strategy:
 * - Find all users without preferences
 * - Create default preferences for each
 *
 * Defaults:
 * - theme: 'light'
 * - locale: 'en'
 * - notifications enabled
 */
async function createDefaultUserPreferences() {
  console.log('👤 Phase 2: Creating default user preferences...');

  const usersWithoutPrefs = await prisma.user.findMany({
    where: { preferences: null },
    select: { id: true, email: true },
  });

  if (usersWithoutPrefs.length === 0) {
    console.log('  ℹ️  No users without preferences');
    return;
  }

  console.log(`  Found ${usersWithoutPrefs.length} users without preferences`);

  for (const user of usersWithoutPrefs) {
    await prisma.userPreferences.create({
      data: {
        userId: user.id,
        theme: 'light',
        locale: 'en',
        emailNotifications: true,
        pushNotifications: true,
        compactMode: false,
        sidebarOpen: true,
      },
    });

    console.log(`  ✓ Created preferences for ${user.email}`);
  }

  console.log(`  📊 Created preferences for ${usersWithoutPrefs.length} users\n`);
}

/**
 * Phase 3: Create TenantSettings for existing tenants
 *
 * Strategy:
 * - Find all tenants without settings
 * - Create default settings for each
 *
 * Defaults:
 * - primaryColor: '#3b82f6' (Tailwind blue)
 * - secondaryColor: '#8b5cf6' (Tailwind purple)
 * - timezone: 'UTC'
 */
async function createDefaultTenantSettings() {
  console.log('🏢 Phase 3: Creating default tenant settings...');

  const tenantsWithoutSettings = await prisma.tenant.findMany({
    where: { settings: null },
    select: { id: true, name: true, slug: true },
  });

  if (tenantsWithoutSettings.length === 0) {
    console.log('  ℹ️  No tenants without settings');
    return;
  }

  console.log(`  Found ${tenantsWithoutSettings.length} tenants without settings`);

  for (const tenant of tenantsWithoutSettings) {
    await prisma.tenantSettings.create({
      data: {
        tenantId: tenant.id,
        primaryColor: '#3b82f6',
        secondaryColor: '#8b5cf6',
        timezone: 'UTC',
        dateFormat: 'YYYY-MM-DD',
        timeFormat: 'HH:mm',
        allowSelfSignup: false,
        requireEmailVerification: true,
      },
    });

    console.log(`  ✓ Created settings for ${tenant.name} (${tenant.slug})`);
  }

  console.log(`  📊 Created settings for ${tenantsWithoutSettings.length} tenants\n`);
}

/**
 * Verification: Check migration status
 *
 * Can be run independently to verify migration status
 */
export async function verifyMigration() {
  console.log('🔍 Verifying migration status...\n');

  // Check subscriptions
  const subsWithoutPlanId = await prisma.subscription.count({
    where: { planId: null },
  });
  const totalSubs = await prisma.subscription.count();
  console.log(`  Subscriptions with planId: ${totalSubs - subsWithoutPlanId}/${totalSubs}`);

  // Check user preferences
  const usersWithoutPrefs = await prisma.user.count({
    where: { preferences: null },
  });
  const totalUsers = await prisma.user.count();
  console.log(`  Users with preferences: ${totalUsers - usersWithoutPrefs}/${totalUsers}`);

  // Check tenant settings
  const tenantsWithoutSettings = await prisma.tenant.count({
    where: { settings: null },
  });
  const totalTenants = await prisma.tenant.count();
  console.log(`  Tenants with settings: ${totalTenants - tenantsWithoutSettings}/${totalTenants}`);

  console.log('');

  if (subsWithoutPlanId === 0 && usersWithoutPrefs === 0 && tenantsWithoutSettings === 0) {
    console.log('✅ Migration fully complete!');
    return true;
  } else {
    console.log('⚠️  Migration incomplete, run migration script again');
    return false;
  }
}

// Run migration
main()
  .catch((e) => {
    console.error('❌ Migration failed:');
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
