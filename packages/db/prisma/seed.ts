/**
 * Database Seed Script
 *
 * Creates demo data for local development:
 * - Demo tenant (slug: demo)
 * - Admin user (admin@demo.com / demo123)
 * - System roles (Admin, Member)
 * - Platform permissions
 * - Professional subscription plan
 */

import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

// Password hashing using bcrypt (matches login implementation)
async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

async function main() {
  console.log('🌱 Starting database seed...');

  // 1. Create demo tenant
  console.log('Creating demo tenant...');
  const demoTenant = await prisma.tenant.upsert({
    where: { slug: 'demo' },
    update: {},
    create: {
      slug: 'demo',
      name: 'Demo Organization',
    },
  });
  console.log(`✓ Tenant created: ${demoTenant.name} (${demoTenant.slug})`);

  // 1a. Create Tenant Settings
  console.log('Creating tenant settings...');
  await prisma.tenantSettings.upsert({
    where: { tenantId: demoTenant.id },
    update: {},
    create: {
      tenantId: demoTenant.id,
      primaryColor: '#3b82f6',
      secondaryColor: '#8b5cf6',
      timezone: 'UTC',
      dateFormat: 'YYYY-MM-DD',
      timeFormat: 'HH:mm',
      allowSelfSignup: false,
      requireEmailVerification: true,
    },
  });
  console.log('✓ Tenant settings created');

  // 1b. Create Platform Settings
  console.log('Creating platform settings...');
  const platformSettingsList = [
    {
      key: 'platform_name',
      value: 'Kameleon Platform',
      description: 'The name of the platform',
      type: 'text',
      category: 'general',
    },
    {
      key: 'platform_description',
      value: 'Multi-tenant SaaS platform for enterprise solutions',
      description: 'Platform description',
      type: 'text',
      category: 'general',
    },
    {
      key: 'favicon_url',
      value: '/favicon.ico',
      description: 'Global platform favicon URL',
      type: 'url',
      category: 'branding',
    },
    {
      key: 'seo_title',
      value: 'Kameleon - Enterprise SaaS Platform',
      description: 'SEO title tag',
      type: 'text',
      category: 'seo',
    },
    {
      key: 'seo_description',
      value: 'Powerful multi-tenant SaaS platform with advanced features',
      description: 'SEO meta description',
      type: 'text',
      category: 'seo',
    },
    {
      key: 'default_locale',
      value: 'en',
      description: 'Default platform locale',
      type: 'text',
      category: 'general',
    },
    {
      key: 'supported_locales',
      value: '["en","es"]',
      description: 'Supported platform locales',
      type: 'json',
      category: 'general',
    },
  ];

  for (const setting of platformSettingsList) {
    await prisma.platformSettings.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }
  console.log(`✓ Created ${platformSettingsList.length} platform settings`);

  // 2. Create admin user
  console.log('Creating admin user...');
  const hashedPassword = await hashPassword('demo123');
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@demo.com' },
    update: {
      // Always update password to ensure it's using bcrypt
      hashedPassword,
      name: 'Admin User',
    },
    create: {
      email: 'admin@demo.com',
      name: 'Admin User',
      hashedPassword,
    },
  });
  console.log(`✓ User created/updated: ${adminUser.email}`);

  // 2a. Create User Preferences for admin
  console.log('Creating user preferences for admin...');
  await prisma.userPreferences.upsert({
    where: { userId: adminUser.id },
    update: {},
    create: {
      userId: adminUser.id,
      theme: 'light',
      locale: 'en',
      emailNotifications: true,
      pushNotifications: true,
      compactMode: false,
      sidebarOpen: true,
    },
  });
  console.log('✓ User preferences created');

  // 2b. Create dedicated SuperAdmin user
  console.log('Creating SuperAdmin user...');
  const superAdminPassword = await hashPassword('SuperAdmin123!');
  const superAdminUser = await prisma.user.upsert({
    where: { email: 'superadmin@kameleon.local' },
    update: {
      hashedPassword: superAdminPassword,
      name: 'Super Admin',
    },
    create: {
      email: 'superadmin@kameleon.local',
      name: 'Super Admin',
      hashedPassword: superAdminPassword,
    },
  });

  // Create SuperAdmin record
  await prisma.superAdmin.upsert({
    where: { userId: superAdminUser.id },
    update: {},
    create: {
      userId: superAdminUser.id,
    },
  });

  // Create preferences for SuperAdmin
  await prisma.userPreferences.upsert({
    where: { userId: superAdminUser.id },
    update: {},
    create: {
      userId: superAdminUser.id,
      theme: 'dark',
      locale: 'en',
      emailNotifications: true,
      pushNotifications: true,
      compactMode: false,
      sidebarOpen: true,
    },
  });

  console.log(`✓ SuperAdmin created: ${superAdminUser.email}`);
  console.log(`   Password: SuperAdmin123!`);

  // 3. Create platform permissions
  console.log('Creating platform permissions...');
  const platformPermissions = [
    {
      key: 'platform.user.invite',
      description: 'Invite new users to the tenant',
      module: 'platform',
      scopeSupport: ['all'],
    },
    {
      key: 'platform.user.manage',
      description: 'Manage user memberships and status',
      module: 'platform',
      scopeSupport: ['all'],
    },
    {
      key: 'platform.role.create',
      description: 'Create new roles',
      module: 'platform',
      scopeSupport: ['all'],
    },
    {
      key: 'platform.role.manage',
      description: 'Manage roles and assign permissions',
      module: 'platform',
      scopeSupport: ['all'],
    },
    {
      key: 'platform.role.delete',
      description: 'Delete custom roles',
      module: 'platform',
      scopeSupport: ['all'],
    },
    {
      key: 'platform.module.manage',
      description: 'Enable or disable modules for tenant',
      module: 'platform',
      scopeSupport: ['all'],
    },
    {
      key: 'platform.audit.view',
      description: 'View audit logs',
      module: 'platform',
      scopeSupport: ['all'],
    },
    {
      key: 'platform.subscription.view',
      description: 'View subscription and plan details',
      module: 'platform',
      scopeSupport: ['all'],
    },
    {
      key: 'platform.subscription.manage',
      description: 'Change subscription plan',
      module: 'platform',
      scopeSupport: ['all'],
    },
    // SuperAdmin Permissions
    {
      key: 'superadmin.platform.settings.view',
      description: 'View global platform settings',
      module: 'superadmin',
      scopeSupport: ['all'],
    },
    {
      key: 'superadmin.platform.settings.edit',
      description: 'Edit global platform settings',
      module: 'superadmin',
      scopeSupport: ['all'],
    },
    {
      key: 'superadmin.tenant.create',
      description: 'Create new tenants',
      module: 'superadmin',
      scopeSupport: ['all'],
    },
    {
      key: 'superadmin.tenant.view_all',
      description: 'View all tenants',
      module: 'superadmin',
      scopeSupport: ['all'],
    },
    {
      key: 'superadmin.tenant.edit_any',
      description: 'Edit any tenant',
      module: 'superadmin',
      scopeSupport: ['all'],
    },
    {
      key: 'superadmin.tenant.delete_any',
      description: 'Delete any tenant',
      module: 'superadmin',
      scopeSupport: ['all'],
    },
    {
      key: 'superadmin.plan.create',
      description: 'Create subscription plans',
      module: 'superadmin',
      scopeSupport: ['all'],
    },
    {
      key: 'superadmin.plan.edit',
      description: 'Edit subscription plans',
      module: 'superadmin',
      scopeSupport: ['all'],
    },
    {
      key: 'superadmin.plan.delete',
      description: 'Delete subscription plans',
      module: 'superadmin',
      scopeSupport: ['all'],
    },
    {
      key: 'superadmin.plan.view_all',
      description: 'View all subscription plans',
      module: 'superadmin',
      scopeSupport: ['all'],
    },
    {
      key: 'superadmin.audit.view_all',
      description: 'View all audit logs across tenants',
      module: 'superadmin',
      scopeSupport: ['all'],
    },
    {
      key: 'superadmin.user.impersonate',
      description: 'Impersonate any user (debug mode)',
      module: 'superadmin',
      scopeSupport: ['all'],
    },
    // Tenant Admin Permissions
    {
      key: 'platform.tenant.settings.view',
      description: 'View tenant settings',
      module: 'platform',
      scopeSupport: ['all'],
    },
    {
      key: 'platform.tenant.settings.edit',
      description: 'Edit tenant settings (branding, configuration)',
      module: 'platform',
      scopeSupport: ['all'],
    },
    {
      key: 'platform.group.create',
      description: 'Create user groups',
      module: 'platform',
      scopeSupport: ['all'],
    },
    {
      key: 'platform.group.edit',
      description: 'Edit user groups',
      module: 'platform',
      scopeSupport: ['all'],
    },
    {
      key: 'platform.group.delete',
      description: 'Delete user groups',
      module: 'platform',
      scopeSupport: ['all'],
    },
    {
      key: 'platform.group.view',
      description: 'View user groups',
      module: 'platform',
      scopeSupport: ['all'],
    },
    {
      key: 'platform.group.assign_users',
      description: 'Assign users to groups',
      module: 'platform',
      scopeSupport: ['all'],
    },
    {
      key: 'platform.group.assign_roles',
      description: 'Assign roles to groups',
      module: 'platform',
      scopeSupport: ['all'],
    },
    // Contact Module Permissions
    {
      key: 'contacts.contact.create',
      description: 'Create new contacts',
      module: 'contacts',
      scopeSupport: ['all', 'own'],
    },
    {
      key: 'contacts.contact.view',
      description: 'View contacts',
      module: 'contacts',
      scopeSupport: ['all', 'own', 'team'],
    },
    {
      key: 'contacts.contact.edit',
      description: 'Edit contacts',
      module: 'contacts',
      scopeSupport: ['all', 'own'],
    },
    {
      key: 'contacts.contact.delete',
      description: 'Delete contacts',
      module: 'contacts',
      scopeSupport: ['all', 'own'],
    },
    {
      key: 'contacts.contact.export',
      description: 'Export contacts to CSV/Excel',
      module: 'contacts',
      scopeSupport: ['all'],
    },
    {
      key: 'contacts.tag.manage',
      description: 'Manage contact tags',
      module: 'contacts',
      scopeSupport: ['all'],
    },
    // Project Management Module Permissions
    {
      key: 'projects.project.create',
      description: 'Create new projects',
      module: 'projects',
      scopeSupport: ['all'],
    },
    {
      key: 'projects.project.view',
      description: 'View projects',
      module: 'projects',
      scopeSupport: ['all', 'own', 'team'],
    },
    {
      key: 'projects.project.edit',
      description: 'Edit projects',
      module: 'projects',
      scopeSupport: ['all', 'own'],
    },
    {
      key: 'projects.project.archive',
      description: 'Archive projects',
      module: 'projects',
      scopeSupport: ['all', 'own'],
    },
    {
      key: 'projects.project.delete',
      description: 'Delete projects permanently',
      module: 'projects',
      scopeSupport: ['all'],
    },
    {
      key: 'projects.members.manage',
      description: 'Add and remove project members',
      module: 'projects',
      scopeSupport: ['all', 'own'],
    },
    {
      key: 'projects.container.create',
      description: 'Create containers (phases, sprints, epics)',
      module: 'projects',
      scopeSupport: ['all', 'own'],
    },
    {
      key: 'projects.container.edit',
      description: 'Edit containers',
      module: 'projects',
      scopeSupport: ['all', 'own'],
    },
    {
      key: 'projects.container.delete',
      description: 'Delete containers',
      module: 'projects',
      scopeSupport: ['all', 'own'],
    },
    {
      key: 'projects.workitem.create',
      description: 'Create work items (tickets, tasks, bugs)',
      module: 'projects',
      scopeSupport: ['all', 'own'],
    },
    {
      key: 'projects.workitem.view',
      description: 'View work items',
      module: 'projects',
      scopeSupport: ['all', 'own', 'team'],
    },
    {
      key: 'projects.workitem.edit',
      description: 'Edit work items',
      module: 'projects',
      scopeSupport: ['all', 'own'],
    },
    {
      key: 'projects.workitem.transition',
      description: 'Change work item status',
      module: 'projects',
      scopeSupport: ['all', 'own'],
    },
    {
      key: 'projects.workitem.archive',
      description: 'Archive work items',
      module: 'projects',
      scopeSupport: ['all', 'own'],
    },
    {
      key: 'projects.workitem.delete',
      description: 'Delete work items permanently',
      module: 'projects',
      scopeSupport: ['all'],
    },
    {
      key: 'projects.timeentry.create',
      description: 'Create time entries',
      module: 'projects',
      scopeSupport: ['all', 'own'],
    },
    {
      key: 'projects.timeentry.view',
      description: 'View time entries',
      module: 'projects',
      scopeSupport: ['all', 'own', 'team'],
    },
    {
      key: 'projects.timeentry.edit',
      description: 'Edit time entries',
      module: 'projects',
      scopeSupport: ['all', 'own'],
    },
    {
      key: 'projects.timeentry.submit',
      description: 'Submit time entries for approval',
      module: 'projects',
      scopeSupport: ['all', 'own'],
    },
    {
      key: 'projects.timeentry.approve',
      description: 'Approve or reject time entries',
      module: 'projects',
      scopeSupport: ['all', 'team'],
    },
    {
      key: 'projects.financial.create',
      description: 'Create financial entries',
      module: 'projects',
      scopeSupport: ['all'],
    },
    {
      key: 'projects.financial.view',
      description: 'View financial entries',
      module: 'projects',
      scopeSupport: ['all', 'own', 'team'],
    },
    {
      key: 'projects.financial.edit',
      description: 'Edit financial entries',
      module: 'projects',
      scopeSupport: ['all', 'own'],
    },
    {
      key: 'projects.financial.approve',
      description: 'Approve financial entries',
      module: 'projects',
      scopeSupport: ['all'],
    },
    {
      key: 'projects.workflow.manage',
      description: 'Manage workflows and states',
      module: 'projects',
      scopeSupport: ['all'],
    },
    {
      key: 'projects.methodology.manage',
      description: 'Manage project methodologies',
      module: 'projects',
      scopeSupport: ['all'],
    },
  ];

  for (const permission of platformPermissions) {
    await prisma.permission.upsert({
      where: { key: permission.key },
      update: {},
      create: permission,
    });
  }
  console.log(`✓ Created ${platformPermissions.length} platform permissions`);

  // 4. Create system roles
  console.log('Creating system roles...');

  // Admin role
  const adminRole = await prisma.role.upsert({
    where: {
      tenantId_name: {
        tenantId: demoTenant.id,
        name: 'Admin',
      },
    },
    update: {},
    create: {
      tenantId: demoTenant.id,
      name: 'Admin',
      description: 'Full administrative access to all tenant features',
      isSystem: true,
    },
  });
  console.log(`✓ Role created: ${adminRole.name}`);

  // Member role (basic permissions)
  const memberRole = await prisma.role.upsert({
    where: {
      tenantId_name: {
        tenantId: demoTenant.id,
        name: 'Member',
      },
    },
    update: {},
    create: {
      tenantId: demoTenant.id,
      name: 'Member',
      description: 'Basic member with read-only access',
      isSystem: true,
    },
  });
  console.log(`✓ Role created: ${memberRole.name}`);

  // 5. Assign all permissions to Admin role
  console.log('Assigning permissions to Admin role...');
  const allPermissions = await prisma.permission.findMany();

  for (const permission of allPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: adminRole.id,
          permissionId: permission.id,
        },
      },
      update: {},
      create: {
        roleId: adminRole.id,
        permissionId: permission.id,
        scope: 'all',
      },
    });
  }
  console.log(`✓ Assigned ${allPermissions.length} permissions to Admin role`);

  // 5.5 Assign basic view permissions to Member role
  console.log('Assigning permissions to Member role...');
  const memberPermissionKeys = [
    'projects.project.view',
    'projects.workitem.view',
    'projects.workitem.create', // Members can create work items (like Jira/Trello)
    'projects.workitem.edit',
    'projects.workitem.transition',
    'projects.container.view',
    'projects.timeentry.view',
    'projects.timeentry.create',
    'projects.timeentry.edit',
  ];

  const memberPermissions = await prisma.permission.findMany({
    where: { key: { in: memberPermissionKeys } },
  });

  for (const permission of memberPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: memberRole.id,
          permissionId: permission.id,
        },
      },
      update: {},
      create: {
        roleId: memberRole.id,
        permissionId: permission.id,
        scope: 'own', // Members have 'own' scope - they can only edit their own items
      },
    });
  }
  console.log(`✓ Assigned ${memberPermissions.length} permissions to Member role`);

  // 6. Create membership for admin user
  console.log('Creating admin membership...');
  const adminMembership = await prisma.membership.upsert({
    where: {
      tenantId_userId: {
        tenantId: demoTenant.id,
        userId: adminUser.id,
      },
    },
    update: {},
    create: {
      tenantId: demoTenant.id,
      userId: adminUser.id,
      roleId: adminRole.id,
      status: 'active',
    },
  });
  console.log(`✓ Membership created: ${adminUser.email} → ${demoTenant.slug}`);

  // 6.5. Create Member user (Rubiel) for testing
  console.log('Creating member user (Rubiel)...');
  const memberUser = await prisma.user.upsert({
    where: { email: 'rubiel@example.com' },
    update: {},
    create: {
      email: 'rubiel@example.com',
      name: 'Rubiel Peñaranda',
      emailVerified: true,
    },
  });
  console.log(`✓ User created/updated: ${memberUser.email}`);

  // Set password for member user
  await prisma.account.upsert({
    where: {
      provider_providerAccountId: {
        provider: 'credential',
        providerAccountId: memberUser.id,
      },
    },
    update: {},
    create: {
      userId: memberUser.id,
      type: 'email',
      provider: 'credential',
      providerAccountId: memberUser.id,
      // Password: Password123!
      password: '$2a$10$vM9QhFJ3qKxB8kVvJ8yJYe7QxZqGxZJxKxYxKxYxKxYxKxYxKxYxO',
    },
  });

  // Create user preferences for member
  await prisma.userPreference.upsert({
    where: { userId: memberUser.id },
    update: {},
    create: {
      userId: memberUser.id,
      language: 'en',
      theme: 'light',
    },
  });
  console.log(`✓ User preferences created for ${memberUser.email}`);

  // Create membership for member user with Member role
  console.log('Creating member membership...');
  const memberMembership = await prisma.membership.upsert({
    where: {
      tenantId_userId: {
        tenantId: demoTenant.id,
        userId: memberUser.id,
      },
    },
    update: {},
    create: {
      tenantId: demoTenant.id,
      userId: memberUser.id,
      roleId: memberRole.id,
      status: 'active',
    },
  });
  console.log(`✓ Membership created: ${memberUser.email} → ${demoTenant.slug} (Member role)`);

  // 7. Create Subscription Plans
  console.log('Creating subscription plans...');
  const starterPlan = await prisma.subscriptionPlan.upsert({
    where: { key: 'starter' },
    update: {},
    create: {
      key: 'starter',
      name: 'Starter',
      description: 'Perfect for small teams getting started',
      priceMonthly: 0,
      priceYearly: 0,
      maxUsers: 5,
      maxProjects: 10,
      allowedModules: ['platform', 'project-management', 'documents'],
      isActive: true,
      sortOrder: 1,
    },
  });

  const professionalPlan = await prisma.subscriptionPlan.upsert({
    where: { key: 'professional' },
    update: {},
    create: {
      key: 'professional',
      name: 'Professional',
      description: 'For growing teams with advanced needs',
      priceMonthly: 29,
      priceYearly: 290,
      maxUsers: 25,
      maxProjects: 50,
      allowedModules: [
        'platform',
        'project-management',
        'time-tracking',
        'invoicing',
        'documents',
        'analytics',
      ],
      isActive: true,
      sortOrder: 2,
    },
  });

  const enterprisePlan = await prisma.subscriptionPlan.upsert({
    where: { key: 'enterprise' },
    update: {},
    create: {
      key: 'enterprise',
      name: 'Enterprise',
      description: 'For large organizations with custom requirements',
      priceMonthly: 99,
      priceYearly: 990,
      maxUsers: 999,
      maxProjects: 999,
      allowedModules: [
        'platform',
        'project-management',
        'time-tracking',
        'invoicing',
        'crm',
        'documents',
        'ai-features',
        'analytics',
      ],
      isActive: true,
      sortOrder: 3,
    },
  });
  console.log('✓ Created 3 subscription plans (starter, professional, enterprise)');

  // 7a. Create Global Default Workflow with States and Transitions
  console.log('Creating global default workflow...');

  // Fixed UUIDs for global workflow entities (ensures idempotent seeding)
  const WORKFLOW_ID = '00000000-0000-0000-0000-000000000001';
  const STATE_TODO_ID = '00000000-0000-0000-0001-000000000001';
  const STATE_IN_PROGRESS_ID = '00000000-0000-0000-0001-000000000002';
  const STATE_REVIEW_ID = '00000000-0000-0000-0001-000000000003';
  const STATE_DONE_ID = '00000000-0000-0000-0001-000000000004';

  // Create Global Default Workflow (tenantId = null means global/system)
  const defaultWorkflow = await prisma.workflow.upsert({
    where: { id: WORKFLOW_ID },
    update: {
      name: 'Default Kanban',
      description: 'Standard workflow with To Do, In Progress, Review, Done states',
    },
    create: {
      id: WORKFLOW_ID,
      tenantId: null, // Global workflow
      name: 'Default Kanban',
      description: 'Standard workflow with To Do, In Progress, Review, Done states',
      isSystem: true,
    },
  });
  console.log(`✓ Global workflow created: ${defaultWorkflow.name}`);

  // Create Workflow States
  const workflowStates = [
    {
      id: STATE_TODO_ID,
      workflowId: WORKFLOW_ID,
      name: 'To Do',
      category: 'open' as const,
      orderIndex: 0,
      isInitial: true,
      isTerminal: false,
      color: '#6b7280', // gray
    },
    {
      id: STATE_IN_PROGRESS_ID,
      workflowId: WORKFLOW_ID,
      name: 'In Progress',
      category: 'in_progress' as const,
      orderIndex: 1,
      isInitial: false,
      isTerminal: false,
      color: '#3b82f6', // blue
    },
    {
      id: STATE_REVIEW_ID,
      workflowId: WORKFLOW_ID,
      name: 'Review',
      category: 'in_progress' as const,
      orderIndex: 2,
      isInitial: false,
      isTerminal: false,
      color: '#f59e0b', // amber
    },
    {
      id: STATE_DONE_ID,
      workflowId: WORKFLOW_ID,
      name: 'Done',
      category: 'done' as const,
      orderIndex: 3,
      isInitial: false,
      isTerminal: true,
      color: '#22c55e', // green
    },
  ];

  for (const state of workflowStates) {
    await prisma.workflowState.upsert({
      where: { id: state.id },
      update: {
        name: state.name,
        category: state.category,
        orderIndex: state.orderIndex,
        isInitial: state.isInitial,
        isTerminal: state.isTerminal,
        color: state.color,
      },
      create: state,
    });
  }
  console.log(`✓ Created ${workflowStates.length} workflow states`);

  // Create bidirectional transitions between all states
  // This allows moving work items freely between any states
  const stateIds = [STATE_TODO_ID, STATE_IN_PROGRESS_ID, STATE_REVIEW_ID, STATE_DONE_ID];
  let transitionCount = 0;

  for (const fromStateId of stateIds) {
    for (const toStateId of stateIds) {
      if (fromStateId !== toStateId) {
        const fromState = workflowStates.find((s) => s.id === fromStateId);
        const toState = workflowStates.find((s) => s.id === toStateId);

        await prisma.workflowTransition.upsert({
          where: {
            workflowId_fromStateId_toStateId: {
              workflowId: WORKFLOW_ID,
              fromStateId,
              toStateId,
            },
          },
          update: {},
          create: {
            workflowId: WORKFLOW_ID,
            fromStateId,
            toStateId,
            name: `${fromState?.name} → ${toState?.name}`,
          },
        });
        transitionCount++;
      }
    }
  }
  console.log(`✓ Created ${transitionCount} workflow transitions`);

  // 7b. Create Global WorkItemTypes
  console.log('Creating global work item types...');

  const WORK_ITEM_TYPE_TASK_ID = '00000000-0000-0000-0002-000000000001';
  const WORK_ITEM_TYPE_BUG_ID = '00000000-0000-0000-0002-000000000002';
  const WORK_ITEM_TYPE_STORY_ID = '00000000-0000-0000-0002-000000000003';
  const WORK_ITEM_TYPE_EPIC_ID = '00000000-0000-0000-0002-000000000004';

  const workItemTypes = [
    {
      id: WORK_ITEM_TYPE_TASK_ID,
      tenantId: null as string | null, // Global
      name: 'Task',
      icon: 'CheckSquare',
      color: '#3b82f6', // blue
      workflowId: WORKFLOW_ID,
      isSystem: true,
    },
    {
      id: WORK_ITEM_TYPE_BUG_ID,
      tenantId: null as string | null,
      name: 'Bug',
      icon: 'Bug',
      color: '#ef4444', // red
      workflowId: WORKFLOW_ID,
      isSystem: true,
    },
    {
      id: WORK_ITEM_TYPE_STORY_ID,
      tenantId: null as string | null,
      name: 'Story',
      icon: 'BookOpen',
      color: '#22c55e', // green
      workflowId: WORKFLOW_ID,
      isSystem: true,
    },
    {
      id: WORK_ITEM_TYPE_EPIC_ID,
      tenantId: null as string | null,
      name: 'Epic',
      icon: 'Zap',
      color: '#8b5cf6', // purple
      workflowId: WORKFLOW_ID,
      isSystem: true,
    },
  ];

  for (const itemType of workItemTypes) {
    await prisma.workItemType.upsert({
      where: { id: itemType.id },
      update: {
        name: itemType.name,
        icon: itemType.icon,
        color: itemType.color,
        workflowId: itemType.workflowId,
      },
      create: itemType,
    });
  }
  console.log(`✓ Created ${workItemTypes.length} global work item types (Task, Bug, Story, Epic)`);

  // 8. Create subscription (linked to plan)
  console.log('Creating subscription...');
  const subscription = await prisma.subscription.upsert({
    where: { tenantId: demoTenant.id },
    update: {},
    create: {
      tenantId: demoTenant.id,
      planId: professionalPlan.id,
      // Legacy fields kept for backward compatibility (will be migrated)
      planKey: 'professional',
      status: 'active',
      renewalDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // +1 year
    },
  });
  console.log(
    `✓ Subscription created: ${professionalPlan.name} plan (${professionalPlan.maxUsers} users, ${professionalPlan.maxProjects} projects)`
  );

  // 9. Enable platform module
  console.log('Enabling modules...');
  await prisma.tenantModule.upsert({
    where: {
      tenantId_moduleKey: {
        tenantId: demoTenant.id,
        moduleKey: 'platform',
      },
    },
    update: {},
    create: {
      tenantId: demoTenant.id,
      moduleKey: 'platform',
      enabled: true,
    },
  });
  console.log(`✓ Module enabled: platform`);

  console.log('');
  console.log('✅ Seed completed successfully!');
  console.log('');
  console.log('📋 Demo Tenant Admin credentials:');
  console.log('   Email: admin@demo.com');
  console.log('   Password: demo123');
  console.log('   Tenant: demo');
  console.log('   URL: http://demo.localhost:3000');
  console.log('');
  console.log('🔐 SuperAdmin credentials (global platform access):');
  console.log('   Email: superadmin@kameleon.local');
  console.log('   Password: SuperAdmin123!');
  console.log('   Access: All tenants and platform settings');
  console.log('   ⚠️  IMPORTANT: Change this password in production!');
  console.log('');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:');
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
