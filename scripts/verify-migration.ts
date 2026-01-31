/**
 * Migration Verification Script
 *
 * Verifies that the subscription plans migration was successful.
 * Checks:
 * - All subscriptions have valid planId
 * - SuperAdmin user exists and can authenticate
 * - PlatformSettings have default values
 * - SubscriptionPlans table has all expected plans
 *
 * Usage:
 *   pnpm tsx scripts/verify-migration.ts
 */

import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

interface VerificationResult {
  passed: boolean;
  message: string;
  details?: string;
}

async function verifySubscriptions(): Promise<VerificationResult> {
  const subscriptions = await prisma.subscription.findMany({
    include: {
      plan: true,
      tenant: {
        select: {
          slug: true,
          name: true,
        },
      },
    },
  });

  const missingPlanId = subscriptions.filter((s) => !s.planId);

  if (missingPlanId.length > 0) {
    return {
      passed: false,
      message: `${missingPlanId.length} subscription(s) missing planId`,
      details: missingPlanId
        .map((s) => `- ${s.tenant.name} (${s.tenant.slug})`)
        .join('\n'),
    };
  }

  const invalidPlanId = subscriptions.filter((s) => s.planId && !s.plan);

  if (invalidPlanId.length > 0) {
    return {
      passed: false,
      message: `${invalidPlanId.length} subscription(s) have invalid planId (plan not found)`,
      details: invalidPlanId
        .map((s) => `- ${s.tenant.name} (${s.tenant.slug}): planId=${s.planId}`)
        .join('\n'),
    };
  }

  return {
    passed: true,
    message: `All ${subscriptions.length} subscription(s) have valid planId`,
  };
}

async function verifySubscriptionPlans(): Promise<VerificationResult> {
  const plans = await prisma.subscriptionPlan.findMany({
    orderBy: { sortOrder: 'asc' },
  });

  const expectedPlans = ['starter', 'professional', 'enterprise'];
  const foundPlans = plans.map((p) => p.key);

  const missingPlans = expectedPlans.filter((key) => !foundPlans.includes(key));

  if (missingPlans.length > 0) {
    return {
      passed: false,
      message: `Missing subscription plans: ${missingPlans.join(', ')}`,
    };
  }

  return {
    passed: true,
    message: `Found ${plans.length} subscription plan(s)`,
    details: plans
      .map(
        (p) =>
          `- ${p.name} (${p.key}): ${p.maxUsers} users, ${p.maxProjects} projects`
      )
      .join('\n'),
  };
}

async function verifyPlatformSettings(): Promise<VerificationResult> {
  const settings = await prisma.platformSettings.findMany();

  const expectedSettings = [
    'platform_name',
    'platform_description',
    'default_locale',
    'supported_locales',
    'favicon_url',
  ];

  const foundSettings = settings.map((s) => s.key);
  const missingSettings = expectedSettings.filter(
    (key) => !foundSettings.includes(key)
  );

  if (missingSettings.length > 0) {
    return {
      passed: false,
      message: `Missing platform settings: ${missingSettings.join(', ')}`,
    };
  }

  return {
    passed: true,
    message: `Found ${settings.length} platform setting(s)`,
    details: settings
      .map((s) => `- ${s.key}: ${s.value.substring(0, 50)}${s.value.length > 50 ? '...' : ''}`)
      .join('\n'),
  };
}

async function verifySuperAdmin(): Promise<VerificationResult> {
  const superAdminUser = await prisma.user.findUnique({
    where: { email: 'superadmin@kameleon.local' },
    include: {
      superAdmin: true,
      preferences: true,
    },
  });

  if (!superAdminUser) {
    return {
      passed: false,
      message: 'SuperAdmin user not found (superadmin@kameleon.local)',
    };
  }

  if (!superAdminUser.superAdmin) {
    return {
      passed: false,
      message: 'User exists but is not marked as SuperAdmin in super_admins table',
    };
  }

  // Verify password
  const passwordValid = await bcrypt.compare(
    'SuperAdmin123!',
    superAdminUser.hashedPassword
  );

  if (!passwordValid) {
    return {
      passed: false,
      message: 'SuperAdmin password does not match expected value',
    };
  }

  if (!superAdminUser.preferences) {
    return {
      passed: false,
      message: 'SuperAdmin user missing preferences',
    };
  }

  return {
    passed: true,
    message: 'SuperAdmin user configured correctly',
    details: [
      `- Email: ${superAdminUser.email}`,
      `- Name: ${superAdminUser.name}`,
      `- Password: Verified`,
      `- Theme: ${superAdminUser.preferences.theme}`,
      `- Locale: ${superAdminUser.preferences.locale}`,
    ].join('\n'),
  };
}

async function verifyPermissions(): Promise<VerificationResult> {
  const permissions = await prisma.permission.findMany({
    where: {
      OR: [
        { module: 'superadmin' },
        { key: { startsWith: 'platform.tenant.settings' } },
        { key: { startsWith: 'platform.group' } },
      ],
    },
  });

  const expectedPermissions = [
    'superadmin.platform.settings.view',
    'superadmin.platform.settings.edit',
    'superadmin.tenant.create',
    'platform.tenant.settings.view',
    'platform.tenant.settings.edit',
    'platform.group.create',
    'platform.group.edit',
    'platform.group.delete',
    'platform.group.view',
    'platform.group.assign_users',
    'platform.group.assign_roles',
  ];

  const foundPermissions = permissions.map((p) => p.key);
  const missingPermissions = expectedPermissions.filter(
    (key) => !foundPermissions.includes(key)
  );

  if (missingPermissions.length > 0) {
    return {
      passed: false,
      message: `Missing permissions: ${missingPermissions.length}`,
      details: missingPermissions.map((p) => `- ${p}`).join('\n'),
    };
  }

  return {
    passed: true,
    message: `Found ${permissions.length} new permission(s)`,
  };
}

async function main() {
  console.log('🔍 Starting migration verification...');
  console.log('');

  const checks = [
    { name: 'Subscription Plans', fn: verifySubscriptionPlans },
    { name: 'Subscriptions', fn: verifySubscriptions },
    { name: 'Platform Settings', fn: verifyPlatformSettings },
    { name: 'SuperAdmin User', fn: verifySuperAdmin },
    { name: 'New Permissions', fn: verifyPermissions },
  ];

  let allPassed = true;

  for (const check of checks) {
    process.stdout.write(`Checking ${check.name}... `);
    const result = await check.fn();

    if (result.passed) {
      console.log(`✅ ${result.message}`);
      if (result.details) {
        console.log(result.details.split('\n').map(line => `   ${line}`).join('\n'));
      }
    } else {
      console.log(`❌ FAILED: ${result.message}`);
      if (result.details) {
        console.log(result.details.split('\n').map(line => `   ${line}`).join('\n'));
      }
      allPassed = false;
    }
    console.log('');
  }

  console.log('─'.repeat(60));
  if (allPassed) {
    console.log('✅ All verification checks passed!');
    console.log('');
    console.log('The migration was successful. You can now:');
    console.log('1. Start the API server: pnpm --filter @kameleon/api dev');
    console.log('2. Start the web server: pnpm --filter @kameleon/web dev');
    console.log('3. Test SuperAdmin login at: http://localhost:3000');
    console.log('   Email: superadmin@kameleon.local');
    console.log('   Password: SuperAdmin123!');
  } else {
    console.log('❌ Some verification checks failed!');
    console.log('');
    console.log('Please review the errors above and:');
    console.log('1. Re-run the seed: pnpm db:seed');
    console.log('2. Re-run the migration: pnpm tsx scripts/migrate-subscription-plans.ts');
    console.log('3. Re-run this verification: pnpm tsx scripts/verify-migration.ts');
    process.exit(1);
  }
  console.log('');
}

main()
  .catch((error) => {
    console.error('Verification failed with error:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
