/**
 * Subscription Plans Migration Script
 *
 * Migrates existing subscriptions from legacy planKey field to new planId FK.
 * This script should be run after seeding SubscriptionPlan table.
 *
 * Usage:
 *   pnpm tsx scripts/migrate-subscription-plans.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface MigrationStats {
  total: number;
  migrated: number;
  alreadyMigrated: number;
  failed: number;
  errors: Array<{ tenantId: string; error: string }>;
}

async function main() {
  console.log('🔄 Starting subscription plans migration...');
  console.log('');

  const stats: MigrationStats = {
    total: 0,
    migrated: 0,
    alreadyMigrated: 0,
    failed: 0,
    errors: [],
  };

  try {
    // 1. Find all subscriptions
    const allSubscriptions = await prisma.subscription.findMany({
      include: {
        tenant: {
          select: {
            slug: true,
            name: true,
          },
        },
      },
    });

    stats.total = allSubscriptions.length;
    console.log(`Found ${stats.total} subscription(s) to process`);
    console.log('');

    // 2. Process each subscription
    for (const subscription of allSubscriptions) {
      const tenantInfo = `${subscription.tenant.name} (${subscription.tenant.slug})`;

      // Check if already migrated
      if (subscription.planId) {
        console.log(`✓ [SKIP] ${tenantInfo} - Already has planId`);
        stats.alreadyMigrated++;
        continue;
      }

      // Check if has planKey to migrate
      if (!subscription.planKey) {
        console.log(`⚠️  [WARN] ${tenantInfo} - No planKey to migrate`);
        stats.failed++;
        stats.errors.push({
          tenantId: subscription.tenantId,
          error: 'Missing planKey',
        });
        continue;
      }

      try {
        // Find matching plan by key
        const plan = await prisma.subscriptionPlan.findUnique({
          where: { key: subscription.planKey },
        });

        if (!plan) {
          console.log(
            `❌ [FAIL] ${tenantInfo} - Plan not found for key: ${subscription.planKey}`
          );
          stats.failed++;
          stats.errors.push({
            tenantId: subscription.tenantId,
            error: `Plan not found: ${subscription.planKey}`,
          });
          continue;
        }

        // Update subscription with planId
        await prisma.subscription.update({
          where: { id: subscription.id },
          data: {
            planId: plan.id,
          },
        });

        console.log(
          `✅ [MIGRATED] ${tenantInfo} - ${subscription.planKey} → ${plan.name}`
        );
        stats.migrated++;
      } catch (error) {
        console.error(`❌ [ERROR] ${tenantInfo} - ${error}`);
        stats.failed++;
        stats.errors.push({
          tenantId: subscription.tenantId,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    console.log('');
    console.log('─'.repeat(60));
    console.log('📊 Migration Summary');
    console.log('─'.repeat(60));
    console.log(`Total subscriptions:     ${stats.total}`);
    console.log(`✅ Successfully migrated: ${stats.migrated}`);
    console.log(`✓  Already migrated:     ${stats.alreadyMigrated}`);
    console.log(`❌ Failed:                ${stats.failed}`);
    console.log('');

    if (stats.errors.length > 0) {
      console.log('⚠️  Errors encountered:');
      for (const error of stats.errors) {
        console.log(`   - Tenant ${error.tenantId}: ${error.error}`);
      }
      console.log('');
    }

    // 3. Verification
    console.log('🔍 Verifying migration...');
    const subscriptionsWithoutPlanId = await prisma.subscription.count({
      where: {
        planId: null,
        planKey: { not: null },
      },
    });

    if (subscriptionsWithoutPlanId > 0) {
      console.log(
        `⚠️  WARNING: ${subscriptionsWithoutPlanId} subscription(s) still missing planId`
      );
      console.log('   Please review errors above and re-run migration');
      process.exit(1);
    } else {
      console.log('✅ Verification passed - All subscriptions have planId');
    }

    console.log('');
    console.log('✅ Migration completed successfully!');
    console.log('');
    console.log('📝 Next steps:');
    console.log('   1. Verify your application works correctly');
    console.log('   2. Monitor for any issues');
    console.log(
      '   3. After 2-3 releases, consider removing legacy planKey field'
    );
    console.log('');
  } catch (error) {
    console.error('');
    console.error('❌ Migration failed with critical error:');
    console.error(error);
    process.exit(1);
  }
}

main()
  .catch((error) => {
    console.error('Unexpected error:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
