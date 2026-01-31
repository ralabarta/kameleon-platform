/**
 * SuperAdmin Service
 *
 * Business logic for global platform administration.
 * Handles platform settings, subscription plans, and tenant management.
 */

import { prisma, enableTenantBypass, disableTenantBypass } from '@kameleon/db';
import { TRPCError } from '@trpc/server';
import * as bcrypt from 'bcrypt';

/**
 * Platform Settings Operations
 */

export async function getPlatformSettings() {
  enableTenantBypass();
  try {
    const settings = await prisma.platformSettings.findMany({
      orderBy: [
        { category: 'asc' },
        { key: 'asc' },
      ],
    });
    return settings;
  } finally {
    disableTenantBypass();
  }
}

export async function updatePlatformSettings(updates: {
  key: string;
  value: string;
  description?: string;
}[]) {
  enableTenantBypass();
  try {
    const results = await Promise.all(
      updates.map((update) =>
        prisma.platformSettings.upsert({
          where: { key: update.key },
          update: {
            value: update.value,
            description: update.description,
          },
          create: {
            key: update.key,
            value: update.value,
            description: update.description,
            type: 'text', // Default type
            category: 'general', // Default category
          },
        })
      )
    );
    return results;
  } finally {
    disableTenantBypass();
  }
}

/**
 * Subscription Plan Operations
 */

export async function listSubscriptionPlans() {
  enableTenantBypass();
  try {
    const plans = await prisma.subscriptionPlan.findMany({
      orderBy: { sortOrder: 'asc' },
    });
    return plans;
  } finally {
    disableTenantBypass();
  }
}

export async function createSubscriptionPlan(data: {
  key: string;
  name: string;
  description?: string;
  priceMonthly?: number;
  priceYearly?: number;
  maxUsers: number;
  maxProjects: number;
  allowedModules: string[];
  features?: object;
  isActive?: boolean;
  sortOrder?: number;
}) {
  enableTenantBypass();
  try {
    // Check if key already exists
    const existing = await prisma.subscriptionPlan.findUnique({
      where: { key: data.key },
    });

    if (existing) {
      throw new TRPCError({
        code: 'CONFLICT',
        message: `Subscription plan with key '${data.key}' already exists`,
      });
    }

    const plan = await prisma.subscriptionPlan.create({
      data: {
        key: data.key,
        name: data.name,
        description: data.description,
        priceMonthly: data.priceMonthly,
        priceYearly: data.priceYearly,
        maxUsers: data.maxUsers,
        maxProjects: data.maxProjects,
        allowedModules: data.allowedModules,
        features: data.features,
        isActive: data.isActive ?? true,
        sortOrder: data.sortOrder ?? 0,
      },
    });

    return plan;
  } finally {
    disableTenantBypass();
  }
}

export async function updateSubscriptionPlan(
  planId: string,
  data: {
    name?: string;
    description?: string;
    priceMonthly?: number;
    priceYearly?: number;
    maxUsers?: number;
    maxProjects?: number;
    allowedModules?: string[];
    features?: object;
    isActive?: boolean;
    sortOrder?: number;
  }
) {
  enableTenantBypass();
  try {
    const plan = await prisma.subscriptionPlan.update({
      where: { id: planId },
      data,
    });
    return plan;
  } catch (error) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Subscription plan not found',
    });
  } finally {
    disableTenantBypass();
  }
}

export async function deleteSubscriptionPlan(planId: string) {
  enableTenantBypass();
  try {
    // Check if plan is in use by any subscriptions
    const subscriptionsCount = await prisma.subscription.count({
      where: { planId },
    });

    if (subscriptionsCount > 0) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: `Cannot delete plan. It is currently in use by ${subscriptionsCount} tenant(s).`,
      });
    }

    await prisma.subscriptionPlan.delete({
      where: { id: planId },
    });

    return { success: true };
  } catch (error) {
    if (error instanceof TRPCError) throw error;
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Subscription plan not found',
    });
  } finally {
    disableTenantBypass();
  }
}

/**
 * Tenant Management Operations
 */

export async function listAllTenants(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
  planId?: string;
  status?: 'active' | 'deactivated' | 'archived';
  includeInactive?: boolean;
}) {
  const page = params?.page ?? 1;
  const pageSize = params?.pageSize ?? 25;
  const skip = (page - 1) * pageSize;

  enableTenantBypass();
  try {
    // Build where clause dynamically
    const conditions: object[] = [];

    // Search filter
    if (params?.search) {
      conditions.push({
        OR: [
          { name: { contains: params.search, mode: 'insensitive' as const } },
          { slug: { contains: params.search, mode: 'insensitive' as const } },
        ],
      });
    }

    // Filter by plan if specified
    if (params?.planId) {
      conditions.push({ subscription: { planId: params.planId } });
    }

    // Filter by specific status if specified
    if (params?.status) {
      conditions.push({ status: params.status });
    } else if (!params?.includeInactive) {
      // Default: only show active tenants
      conditions.push({ status: 'active' });
    }

    const where = conditions.length > 0 ? { AND: conditions } : {};

    const [tenants, total] = await Promise.all([
      prisma.tenant.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          subscription: {
            include: {
              plan: true,
            },
          },
          _count: {
            select: {
              memberships: true,
              roles: true,
            },
          },
        },
      }),
      prisma.tenant.count({ where }),
    ]);

    return {
      tenants,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  } finally {
    disableTenantBypass();
  }
}

/**
 * Get detailed tenant information
 * Includes memberships, modules, settings, and subscription
 */
export async function getTenantDetails(tenantId: string) {
  enableTenantBypass();
  try {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        subscription: {
          include: {
            plan: true,
          },
        },
        tenantModules: true,
        memberships: {
          take: 50,
          orderBy: [
            { status: 'asc' },
            { createdAt: 'asc' },
          ],
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            role: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        _count: {
          select: {
            memberships: true,
            roles: true,
            tenantModules: true,
          },
        },
      },
    });

    if (!tenant) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Tenant not found',
      });
    }

    return tenant;
  } finally {
    disableTenantBypass();
  }
}

/**
 * Create a new tenant with an admin user
 */
export async function createTenant(data: {
  name: string;
  slug: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
  planId: string;
}) {
  enableTenantBypass();
  try {
    // Check if slug is already taken
    const existingTenant = await prisma.tenant.findUnique({
      where: { slug: data.slug },
    });

    if (existingTenant) {
      throw new TRPCError({
        code: 'CONFLICT',
        message: `Tenant with slug '${data.slug}' already exists`,
      });
    }

    // Check if admin email is already in use
    const existingUser = await prisma.user.findUnique({
      where: { email: data.adminEmail },
    });

    if (existingUser) {
      throw new TRPCError({
        code: 'CONFLICT',
        message: `User with email '${data.adminEmail}' already exists`,
      });
    }

    // Get the plan
    const plan = await prisma.subscriptionPlan.findUnique({
      where: { id: data.planId },
    });

    if (!plan) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: `Subscription plan not found`,
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(data.adminPassword, 10);

    // Create tenant, admin user, role, membership, and subscription in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create tenant
      const tenant = await tx.tenant.create({
        data: {
          name: data.name,
          slug: data.slug,
        },
      });

      // Create admin user
      const user = await tx.user.create({
        data: {
          email: data.adminEmail,
          name: data.adminName,
          hashedPassword,
        },
      });

      // Create default Admin role for this tenant
      const adminRole = await tx.role.create({
        data: {
          tenantId: tenant.id,
          name: 'Admin',
          description: 'Tenant administrator with full permissions',
          isSystem: true,
        },
      });

      // Assign all platform permissions to the Admin role
      // This ensures Tenant Admins have full administrative access
      const platformPermissions = await tx.permission.findMany({
        where: {
          module: 'platform', // Only platform permissions, not superadmin
        },
      });

      if (platformPermissions.length > 0) {
        await tx.rolePermission.createMany({
          data: platformPermissions.map((permission) => ({
            roleId: adminRole.id,
            permissionId: permission.id,
            scope: 'all' as const,
          })),
          skipDuplicates: true,
        });
      }

      // Create membership linking user to tenant with admin role
      await tx.membership.create({
        data: {
          tenantId: tenant.id,
          userId: user.id,
          roleId: adminRole.id,
          status: 'active',
        },
      });

      // Create subscription
      await tx.subscription.create({
        data: {
          tenantId: tenant.id,
          planId: plan.id,
          planKey: plan.key,
          status: 'active',
          maxUsers: plan.maxUsers,
          maxProjects: plan.maxProjects,
          allowedModules: plan.allowedModules,
          renewalDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        },
      });

      // Auto-activate all modules from the plan's allowedModules
      if (plan.allowedModules && plan.allowedModules.length > 0) {
        await tx.tenantModule.createMany({
          data: plan.allowedModules.map((moduleKey: string) => ({
            tenantId: tenant.id,
            moduleKey,
            enabled: true,
          })),
          skipDuplicates: true,
        });
      }

      return { tenant, user, adminRole };
    });

    return result.tenant;
  } finally {
    disableTenantBypass();
  }
}

export async function updateTenant(
  tenantId: string,
  data: {
    name?: string;
    slug?: string;
    mfaRequired?: boolean;
    mfaEnforced?: boolean;
    planId?: string;
    status?: 'active' | 'deactivated' | 'archived';
    adminName?: string;
    adminEmail?: string;
  }
) {
  enableTenantBypass();
  try {
    // If slug is being changed, check for conflicts
    if (data.slug) {
      const existing = await prisma.tenant.findFirst({
        where: {
          slug: data.slug,
          NOT: { id: tenantId },
        },
      });

      if (existing) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: `Tenant with slug '${data.slug}' already exists`,
        });
      }
    }

    // If admin email is being changed, check for conflicts
    if (data.adminEmail) {
      const existingUser = await prisma.user.findFirst({
        where: {
          email: data.adminEmail,
          memberships: {
            none: { tenantId },
          },
        },
      });

      if (existingUser) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: `User with email '${data.adminEmail}' already exists`,
        });
      }
    }

    // Prepare tenant update data
    const tenantUpdateData: {
      name?: string;
      slug?: string;
      mfaRequired?: boolean;
      mfaEnforced?: boolean;
      status?: 'active' | 'deactivated' | 'archived';
      archivedAt?: Date | null;
    } = {};

    if (data.name !== undefined) tenantUpdateData.name = data.name;
    if (data.slug !== undefined) tenantUpdateData.slug = data.slug;
    if (data.mfaRequired !== undefined) tenantUpdateData.mfaRequired = data.mfaRequired;
    if (data.mfaEnforced !== undefined) tenantUpdateData.mfaEnforced = data.mfaEnforced;
    if (data.status !== undefined) {
      tenantUpdateData.status = data.status;
      tenantUpdateData.archivedAt = data.status === 'archived' ? new Date() : null;
    }

    // Update tenant
    const tenant = await prisma.tenant.update({
      where: { id: tenantId },
      data: tenantUpdateData,
      include: {
        subscription: {
          include: {
            plan: true,
          },
        },
        memberships: {
          where: { status: 'active' },
          include: {
            user: true,
            role: true,
          },
        },
      },
    });

    // Update subscription plan if planId provided
    if (data.planId && tenant.subscription) {
      const newPlan = await prisma.subscriptionPlan.findUnique({
        where: { id: data.planId },
      });

      if (newPlan) {
        await prisma.subscription.update({
          where: { id: tenant.subscription.id },
          data: {
            planId: data.planId,
            planKey: newPlan.key,
            maxUsers: newPlan.maxUsers,
            maxProjects: newPlan.maxProjects,
            allowedModules: newPlan.allowedModules,
          },
        });

        // Sync TenantModule entries with new plan's allowedModules
        // 1. Remove modules that are no longer allowed in the new plan
        const oldAllowedModules: string[] = tenant.subscription.allowedModules || [];
        const newAllowedModules: string[] = newPlan.allowedModules || [];
        
        const modulesToRemove = oldAllowedModules.filter(
          (m: string) => !newAllowedModules.includes(m)
        );
        
        if (modulesToRemove.length > 0) {
          await prisma.tenantModule.deleteMany({
            where: {
              tenantId,
              moduleKey: { in: modulesToRemove },
            },
          });
        }

        // 2. Add new modules that are in the new plan but weren't in the old plan
        const modulesToAdd = newAllowedModules.filter(
          (m: string) => !oldAllowedModules.includes(m)
        );
        
        if (modulesToAdd.length > 0) {
          await prisma.tenantModule.createMany({
            data: modulesToAdd.map((moduleKey: string) => ({
              tenantId,
              moduleKey,
              enabled: true,
            })),
            skipDuplicates: true,
          });
        }
      }
    }

    // Update admin user if adminName or adminEmail provided
    if ((data.adminName || data.adminEmail) && tenant.memberships.length > 0) {
      // Find the admin membership
      const adminMembership = tenant.memberships.find((m) => m.role?.name === 'Admin')
        || tenant.memberships.find((m) => m.role)
        || tenant.memberships[0];

      if (adminMembership?.userId) {
        const userUpdateData: { name?: string; email?: string } = {};
        if (data.adminName) userUpdateData.name = data.adminName;
        if (data.adminEmail) userUpdateData.email = data.adminEmail;

        await prisma.user.update({
          where: { id: adminMembership.userId },
          data: userUpdateData,
        });
      }
    }

    // Refetch tenant with updated data
    const updatedTenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        subscription: {
          include: {
            plan: true,
          },
        },
        memberships: {
          where: { status: 'active' },
          include: {
            user: { select: { id: true, name: true, email: true } },
            role: { select: { id: true, name: true } },
          },
        },
      },
    });

    return updatedTenant;
  } catch (error) {
    if (error instanceof TRPCError) throw error;
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Tenant not found',
    });
  } finally {
    disableTenantBypass();
  }
}

/**
 * Set tenant status (active, deactivated, archived)
 */
export async function setTenantStatus(
  tenantId: string,
  status: 'active' | 'deactivated' | 'archived'
) {
  enableTenantBypass();
  try {
    const updateData: { status: 'active' | 'deactivated' | 'archived'; archivedAt?: Date | null } = {
      status,
      archivedAt: status === 'archived' ? new Date() : null,
    };

    const tenant = await prisma.tenant.update({
      where: { id: tenantId },
      data: updateData,
      include: {
        subscription: {
          include: {
            plan: true,
          },
        },
      },
    });

    return tenant;
  } catch (error) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Tenant not found',
    });
  } finally {
    disableTenantBypass();
  }
}

export async function deleteTenant(tenantId: string) {
  enableTenantBypass();
  try {
    // Check memberships count to warn about data loss
    const membershipsCount = await prisma.membership.count({
      where: { tenantId },
    });

    // Delete will cascade due to onDelete: Cascade in schema
    await prisma.tenant.delete({
      where: { id: tenantId },
    });

    return {
      success: true,
      message: `Tenant deleted successfully. ${membershipsCount} membership(s) removed.`,
    };
  } catch (error) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Tenant not found',
    });
  } finally {
    disableTenantBypass();
  }
}

/**
 * Dashboard Statistics
 */

export async function getDashboardStats() {
  enableTenantBypass();
  try {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const [
      totalTenants,
      activeTenants,
      deactivatedTenants,
      archivedTenants,
      totalUsers,
      newUsersThisWeek,
      totalSubscriptions,
      activeMemberships,
      planDistribution,
      maintenanceModeSetting,
      recentTenants,
      recentAuditLogs,
    ] = await Promise.all([
      prisma.tenant.count(),
      prisma.tenant.count({ where: { status: 'active' } }),
      prisma.tenant.count({ where: { status: 'deactivated' } }),
      prisma.tenant.count({ where: { status: 'archived' } }),
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: oneWeekAgo } } }),
      prisma.subscription.count({
        where: { status: 'active' },
      }),
      prisma.membership.count({
        where: { status: 'active' },
      }),
      prisma.subscription.groupBy({
        by: ['planId'],
        _count: true,
        where: {
          planId: { not: null },
        },
      }),
      prisma.platformSettings.findUnique({
        where: { key: 'maintenance_mode' },
      }),
      prisma.tenant.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: { id: true, name: true, slug: true, status: true, createdAt: true },
      }),
      prisma.auditLog.findMany({
        take: 10,
        orderBy: { timestamp: 'desc' },
        select: {
          id: true,
          action: true,
          entityType: true,
          entityId: true,
          timestamp: true,
          user: { select: { name: true, email: true } },
          tenant: { select: { name: true } },
        },
      }),
    ]);

    // Get plan details for distribution
    const planIds = planDistribution.map((p) => p.planId!);
    const plans = await prisma.subscriptionPlan.findMany({
      where: { id: { in: planIds } },
      select: { id: true, name: true, key: true, priceMonthly: true },
    });

    const planDistributionWithNames = planDistribution.map((dist) => {
      const plan = plans.find((p) => p.id === dist.planId);
      return {
        planId: dist.planId,
        planName: plan?.name || 'Unknown',
        planKey: plan?.key || 'unknown',
        count: dist._count,
        price: plan?.priceMonthly ? Number(plan.priceMonthly) : 0,
      };
    });

    // Calculate estimated MRR
    const estimatedMRR = planDistributionWithNames.reduce(
      (sum, plan) => sum + (plan.price * plan.count),
      0
    );

    // Format recent activity
    const recentActivity = recentAuditLogs.map((log) => ({
      id: log.id,
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId,
      userName: log.user?.name || log.user?.email || 'System',
      tenantName: log.tenant?.name || null,
      createdAt: log.timestamp,
    }));

    return {
      // Core metrics
      totalTenants,
      totalUsers,
      activeSubscriptions: totalSubscriptions,
      activeMemberships,
      
      // Enhanced metrics
      tenantBreakdown: {
        active: activeTenants,
        deactivated: deactivatedTenants,
        archived: archivedTenants,
      },
      newUsersThisWeek,
      estimatedMRR,
      
      // System status
      maintenanceMode: maintenanceModeSetting?.value === 'true',
      
      // Plan distribution
      planDistribution: planDistributionWithNames,
      
      // Recent data
      recentTenants,
      recentActivity,
    };
  } finally {
    disableTenantBypass();
  }
}

/**
 * Global User Operations
 */

export async function listAllUsers(params: {
  page: number;
  pageSize: number;
  search?: string;
  isSuperAdmin?: boolean;
  hasMfa?: boolean;
  hasMemberships?: boolean;
  tenantId?: string;
}) {
  enableTenantBypass();
  try {
    const skip = (params.page - 1) * params.pageSize;

    // Build where clause dynamically
    const conditions: object[] = [];

    // Search filter
    if (params.search) {
      conditions.push({
        OR: [
          { name: { contains: params.search, mode: 'insensitive' as const } },
          { email: { contains: params.search, mode: 'insensitive' as const } },
        ],
      });
    }

    // SuperAdmin filter
    if (params.isSuperAdmin !== undefined) {
      if (params.isSuperAdmin) {
        conditions.push({ superAdmin: { isNot: null } });
      } else {
        conditions.push({ superAdmin: null });
      }
    }

    // MFA filter
    if (params.hasMfa !== undefined) {
      conditions.push({ mfaEnabled: params.hasMfa });
    }

    // Memberships filter
    if (params.hasMemberships !== undefined) {
      if (params.hasMemberships) {
        conditions.push({
          memberships: { some: { status: 'active' } },
        });
      } else {
        conditions.push({
          memberships: { none: { status: 'active' } },
        });
      }
    }

    // Tenant filter
    if (params.tenantId) {
      conditions.push({
        memberships: {
          some: {
            tenantId: params.tenantId,
            status: 'active',
          },
        },
      });
    }

    const where = conditions.length > 0 ? { AND: conditions } : {};

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: params.pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          superAdmin: true,
          _count: {
            select: { memberships: { where: { status: 'active' } } },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return {
      users: users.map((user) => ({
        id: user.id,
        email: user.email,
        name: user.name,
        isSuperAdmin: !!user.superAdmin,
        mfaEnabled: user.mfaEnabled,
        membershipCount: user._count.memberships,
        createdAt: user.createdAt,
      })),
      total,
      page: params.page,
      pageSize: params.pageSize,
    };
  } finally {
    disableTenantBypass();
  }
}

/**
 * Get detailed user information
 */
export async function getUserDetails(userId: string) {
  enableTenantBypass();
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        superAdmin: true,
        memberships: {
          include: {
            tenant: {
              select: {
                id: true,
                name: true,
                slug: true,
                status: true,
              },
            },
            role: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: [
            { status: 'asc' },
            { createdAt: 'asc' },
          ],
        },
      },
    });

    if (!user) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'User not found',
      });
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      status: user.emailVerified ? 'active' : 'pending',
      isSuperAdmin: !!user.superAdmin,
      mfaEnabled: user.mfaEnabled,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      memberships: user.memberships.map((m) => ({
        id: m.id,
        tenant: m.tenant,
        role: m.role,
        status: m.status,
        createdAt: m.createdAt,
      })),
    };
  } finally {
    disableTenantBypass();
  }
}

/**
 * Update user information
 */
export async function updateUser(
  userId: string,
  data: {
    name?: string;
    email?: string;
    isSuperAdmin?: boolean;
  }
) {
  enableTenantBypass();
  try {
    // Check email uniqueness if changing
    if (data.email) {
      const existing = await prisma.user.findFirst({
        where: {
          email: data.email,
          NOT: { id: userId },
        },
      });

      if (existing) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: `User with email '${data.email}' already exists`,
        });
      }
    }

    // Update user basic info
    const updateData: { name?: string; email?: string } = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.email !== undefined) updateData.email = data.email;

    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    // Handle SuperAdmin status
    if (data.isSuperAdmin !== undefined) {
      if (data.isSuperAdmin) {
        // Add SuperAdmin record if not exists
        await prisma.superAdmin.upsert({
          where: { userId },
          create: { userId },
          update: {},
        });
      } else {
        // Remove SuperAdmin record if exists
        await prisma.superAdmin.deleteMany({
          where: { userId },
        });
      }
    }

    return user;
  } catch (error) {
    if (error instanceof TRPCError) throw error;
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'User not found',
    });
  } finally {
    disableTenantBypass();
  }
}

/**
 * Set user status (active/inactive)
 * Note: Uses emailVerified as a proxy for status since there's no dedicated status field
 */
export async function setUserStatus(userId: string, status: 'active' | 'suspended') {
  enableTenantBypass();
  try {
    // For now, we'll use membership status rather than user status
    // Deactivating a user = deactivating all their memberships
    if (status === 'suspended') {
      await prisma.membership.updateMany({
        where: { userId },
        data: { status: 'suspended' },
      });
    } else {
      await prisma.membership.updateMany({
        where: { userId },
        data: { status: 'active' },
      });
    }

    return { success: true, status };
  } catch (error) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'User not found',
    });
  } finally {
    disableTenantBypass();
  }
}

/**
 * Delete a user permanently
 * Removes all memberships, sessions, and the user record
 */
export async function deleteUser(userId: string) {
  enableTenantBypass();
  try {
    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        superAdmin: true,
      },
    });

    if (!user) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'User not found',
      });
    }

    // Prevent deleting yourself or other SuperAdmins (safety check)
    if (user.superAdmin) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Cannot delete SuperAdmin users. Remove SuperAdmin status first.',
      });
    }

    // Delete in order: group memberships -> memberships -> sessions -> user
    await prisma.$transaction(async (tx) => {
      // Delete user group memberships
      await tx.userGroupMembership.deleteMany({
        where: { userId },
      });

      // Delete memberships
      await tx.membership.deleteMany({
        where: { userId },
      });

      // Delete sessions
      await tx.session.deleteMany({
        where: { userId },
      });

      // Delete user (cascade will handle: mfaSetups, superAdmin, preferences)
      // AuditLogs will have userId set to NULL (onDelete: SetNull)
      await tx.user.delete({
        where: { id: userId },
      });
    });

    return { success: true, deletedUserId: userId };
  } catch (error) {
    if (error instanceof TRPCError) throw error;
    console.error('[deleteUser] Error deleting user:', error);
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Failed to delete user',
    });
  } finally {
    disableTenantBypass();
  }
}

/**
 * Assign user to a tenant with a specific role
 */
export async function assignUserToTenant(
  userId: string,
  tenantId: string,
  roleId: string
) {
  enableTenantBypass();
  try {
    // Check if membership already exists
    const existing = await prisma.membership.findFirst({
      where: { userId, tenantId },
    });

    if (existing) {
      // If exists but inactive, reactivate it
      if (existing.status === 'suspended') {
        const membership = await prisma.membership.update({
          where: { id: existing.id },
          data: { status: 'active', roleId },
          include: {
            tenant: { select: { id: true, name: true } },
            role: { select: { id: true, name: true } },
          },
        });
        return membership;
      }
      
      throw new TRPCError({
        code: 'CONFLICT',
        message: 'User is already a member of this tenant',
      });
    }

    // Create new membership
    const membership = await prisma.membership.create({
      data: {
        userId,
        tenantId,
        roleId,
        status: 'active',
      },
      include: {
        tenant: { select: { id: true, name: true } },
        role: { select: { id: true, name: true } },
      },
    });

    return membership;
  } catch (error) {
    if (error instanceof TRPCError) throw error;
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Failed to assign user to tenant',
    });
  } finally {
    disableTenantBypass();
  }
}

/**
 * Invite a new user to a tenant (SuperAdmin capability)
 * Creates user if doesn't exist, creates membership with 'invited' status
 */
export async function inviteUserToTenant(data: {
  email: string;
  name: string;
  tenantId: string;
  roleId?: string;
  inviterName?: string;
}) {
  enableTenantBypass();
  try {
    // Check if tenant exists
    const tenant = await prisma.tenant.findUnique({
      where: { id: data.tenantId },
      include: {
        roles: {
          where: { isSystem: false }, // Get non-system roles first
          orderBy: { createdAt: 'asc' },
          take: 1,
        },
      },
    });

    if (!tenant) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Tenant not found',
      });
    }

    // Get default role: prefer provided roleId, then first non-system role, then any role
    let roleId = data.roleId;
    if (!roleId) {
      if (tenant.roles.length > 0) {
        roleId = tenant.roles[0].id;
      } else {
        // No non-system roles, try to get any role
        const anyRole = await prisma.role.findFirst({
          where: { tenantId: data.tenantId },
          orderBy: { createdAt: 'asc' },
        });
        if (anyRole) {
          roleId = anyRole.id;
        } else {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'No roles found for tenant. Please create a role first or specify a role.',
          });
        }
      }
    }

    // Check if user already exists
    let user = await prisma.user.findUnique({
      where: { email: data.email },
    });

    let isNewUser = false;

    if (!user) {
      // Create new user with placeholder password
      const { randomBytes } = await import('crypto');
      const placeholderPassword = await bcrypt.hash(
        randomBytes(32).toString('hex'),
        10
      );

      user = await prisma.user.create({
        data: {
          email: data.email,
          name: data.name,
          hashedPassword: placeholderPassword,
        },
      });
      isNewUser = true;
    }

    // Check if membership already exists
    const existingMembership = await prisma.membership.findFirst({
      where: { userId: user.id, tenantId: data.tenantId },
    });

    if (existingMembership) {
      if (existingMembership.status === 'invited') {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'User has already been invited to this tenant',
        });
      }
      throw new TRPCError({
        code: 'CONFLICT',
        message: 'User is already a member of this tenant',
      });
    }

    // Create membership with 'invited' status and invitation token
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiration

    const membership = await prisma.membership.create({
      data: {
        userId: user.id,
        tenantId: data.tenantId,
        roleId,
        status: 'invited',
        invitationToken: {
          create: {
            expiresAt,
          },
        },
      },
      include: {
        user: { select: { id: true, email: true, name: true } },
        tenant: { select: { id: true, name: true, slug: true } },
        role: { select: { id: true, name: true } },
        invitationToken: { select: { token: true, expiresAt: true } },
      },
    });

    // Queue invitation email (import dynamically to avoid circular deps)
    try {
      const { queueInvitationEmail } = await import('../lib/queue');
      await queueInvitationEmail({
        userId: user.id,
        tenantId: data.tenantId,
        inviterName: data.inviterName || 'Platform Administrator',
        inviterEmail: 'admin@kameleon.dev',
        tenantName: membership.tenant.name,
        tenantSlug: membership.tenant.slug,
        invitationToken: membership.invitationToken!.token,
      });
    } catch (emailError) {
      // Log error but don't fail the invitation
      console.error('Failed to queue invitation email:', emailError);
    }

    return {
      membership,
      isNewUser,
    };
  } catch (error) {
    if (error instanceof TRPCError) throw error;
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Failed to invite user to tenant',
    });
  } finally {
    disableTenantBypass();
  }
}

/**
 * Remove user from a tenant
 */
export async function removeUserFromTenant(userId: string, tenantId: string) {
  enableTenantBypass();
  try {
    const membership = await prisma.membership.findFirst({
      where: { userId, tenantId },
    });

    if (!membership) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Membership not found',
      });
    }

    // Soft delete - just set status to inactive
    await prisma.membership.update({
      where: { id: membership.id },
      data: { status: 'suspended' },
    });

    return { success: true };
  } catch (error) {
    if (error instanceof TRPCError) throw error;
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Membership not found',
    });
  } finally {
    disableTenantBypass();
  }
}

/**
 * Hard delete a membership (completely remove from database)
 * This is different from removeUserFromTenant which does soft delete
 * Use cases:
 * - Remove pending invitations sent by mistake
 * - Delete inactive memberships to allow reinvitation
 */
export async function deleteMembership(userId: string, tenantId: string) {
  enableTenantBypass();
  try {
    // Find the membership
    const membership = await prisma.membership.findFirst({
      where: { userId, tenantId },
      include: {
        user: { select: { id: true, email: true, name: true } },
        tenant: { select: { id: true, name: true } },
        role: { select: { id: true, name: true } },
      },
    });

    if (!membership) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Membership not found',
      });
    }

    // Safety check: prevent deleting the last admin of a tenant
    if (membership.role?.name === 'Admin') {
      // Count other active admin memberships in this tenant
      const adminCount = await prisma.membership.count({
        where: {
          tenantId,
          status: 'active',
          role: {
            name: 'Admin',
          },
        },
      });

      if (adminCount <= 1) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Cannot delete the last admin of a tenant. Assign another admin first.',
        });
      }
    }

    // Hard delete the membership
    await prisma.membership.delete({
      where: { id: membership.id },
    });

    return {
      success: true,
      deletedMembership: {
        userId: membership.userId,
        tenantId: membership.tenantId,
        userName: membership.user.name,
        tenantName: membership.tenant.name,
        status: membership.status,
      },
    };
  } catch (error) {
    if (error instanceof TRPCError) throw error;
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Failed to delete membership',
    });
  } finally {
    disableTenantBypass();
  }
}

/**
 * Update user's role in a tenant
 */
export async function updateUserRole(
  userId: string,
  tenantId: string,
  roleId: string
) {
  enableTenantBypass();
  try {
    const membership = await prisma.membership.findFirst({
      where: { userId, tenantId, status: 'active' },
    });

    if (!membership) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Membership not found',
      });
    }

    const updated = await prisma.membership.update({
      where: { id: membership.id },
      data: { roleId },
      include: {
        tenant: { select: { id: true, name: true } },
        role: { select: { id: true, name: true } },
      },
    });

    return updated;
  } catch (error) {
    if (error instanceof TRPCError) throw error;
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Membership not found',
    });
  } finally {
    disableTenantBypass();
  }
}

/**
 * Get all roles for a tenant (for role selection UI)
 */
export async function getTenantRoles(tenantId: string) {
  enableTenantBypass();
  try {
    const roles = await prisma.role.findMany({
      where: { tenantId },
      select: {
        id: true,
        name: true,
        description: true,
        isSystem: true,
      },
      orderBy: { name: 'asc' },
    });
    return roles;
  } finally {
    disableTenantBypass();
  }
}

/**
 * Global Logs Operations
 */

export async function listAllLogs(params: {
  page: number;
  pageSize: number;
  filters?: {
    action?: string;
    entityType?: string;
    tenantId?: string;
    userId?: string;
    dateFrom?: Date;
    dateTo?: Date;
  };
}) {
  enableTenantBypass();
  try {
    const skip = (params.page - 1) * params.pageSize;

    // IMPORTANT: By default, show logs from ALL tenants (platform-wide view)
    // Only filter by tenantId if explicitly provided in filters
    const where: any = {};

    if (params.filters) {
      if (params.filters.action) {
        where.action = params.filters.action;
      }
      if (params.filters.entityType) {
        where.entityType = params.filters.entityType;
      }
      // Only filter by tenant if explicitly requested
      if (params.filters.tenantId) {
        where.tenantId = params.filters.tenantId;
      }
      if (params.filters.userId) {
        where.userId = params.filters.userId;
      }
      if (params.filters.dateFrom || params.filters.dateTo) {
        where.timestamp = {};
        if (params.filters.dateFrom) {
          where.timestamp.gte = params.filters.dateFrom;
        }
        if (params.filters.dateTo) {
          where.timestamp.lte = params.filters.dateTo;
        }
      }
    }

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        skip,
        take: params.pageSize,
        orderBy: { timestamp: 'desc' },
        include: {
          tenant: {
            select: {
              name: true,
              slug: true,
            },
          },
          user: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      }),
      prisma.auditLog.count({ where }),
    ]);

    return {
      logs: logs.map((log) => ({
        id: log.id,
        tenantId: log.tenantId,
        tenantName: log.tenant.name,
        tenantSlug: log.tenant.slug,
        userId: log.userId,
        userName: log.user?.name || null,
        userEmail: log.user?.email || null,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        before: log.before,
        after: log.after,
        timestamp: log.timestamp,
      })),
      total,
      page: params.page,
      pageSize: params.pageSize,
    };
  } finally {
    disableTenantBypass();
  }
}

export async function getLogActions() {
  enableTenantBypass();
  try {
    const actions = await prisma.auditLog.findMany({
      select: { action: true },
      distinct: ['action'],
      orderBy: { action: 'asc' },
    });
    return actions.map((a) => a.action);
  } finally {
    disableTenantBypass();
  }
}

export async function getLogEntityTypes() {
  enableTenantBypass();
  try {
    const types = await prisma.auditLog.findMany({
      select: { entityType: true },
      distinct: ['entityType'],
      orderBy: { entityType: 'asc' },
    });
    return types.map((t) => t.entityType);
  } finally {
    disableTenantBypass();
  }
}

/**
 * Global Permissions Operations
 */

export async function listAllPermissions() {
  enableTenantBypass();
  try {
    const permissions = await prisma.permission.findMany({
      orderBy: [{ module: 'asc' }, { key: 'asc' }],
    });
    return permissions;
  } finally {
    disableTenantBypass();
  }
}

export async function getPermissionStats() {
  enableTenantBypass();
  try {
    // Get total roles count
    const totalRoles = await prisma.role.count();

    // Get count of tenants with roles
    const tenantsWithRoles = await prisma.tenant.count({
      where: {
        roles: {
          some: {},
        },
      },
    });

    // Get permission usage across all roles
    const permissionUsage = await prisma.rolePermission.groupBy({
      by: ['permissionId'],
      _count: true,
    });

    // Get permission details and tenant usage
    const permissionIds = permissionUsage.map((p) => p.permissionId);
    const permissions = await prisma.permission.findMany({
      where: { id: { in: permissionIds } },
      select: { id: true, key: true },
    });

    // Get detailed tenant usage for each permission
    const permissionUsageWithDetails = await Promise.all(
      permissionUsage.map(async (usage) => {
        const permission = permissions.find((p) => p.id === usage.permissionId);

        // Get roles using this permission and their tenants
        const rolesWithTenants = await prisma.rolePermission.findMany({
          where: { permissionId: usage.permissionId },
          include: {
            role: {
              select: {
                tenantId: true,
                tenant: {
                  select: { name: true },
                },
              },
            },
          },
        });

        // Group by tenant
        const tenantUsage = rolesWithTenants.reduce((acc, rp) => {
          const tenantId = rp.role.tenantId;
          const existing = acc.find((t) => t.tenantId === tenantId);

          if (existing) {
            existing.roleCount++;
          } else {
            const tenant = rp.role.tenant;
            acc.push({
              tenantId: tenantId || '',
              tenantName: tenant?.name || 'Unknown',
              roleCount: 1,
            });
          }

          return acc;
        }, [] as Array<{ tenantId: string; tenantName: string; roleCount: number }>);

        return {
          permissionKey: permission?.key || 'unknown',
          roleCount: usage._count,
          tenantUsage,
        };
      })
    );

    return {
      totalRoles,
      tenantsWithRoles,
      permissionUsage: permissionUsageWithDetails,
    };
  } finally {
    disableTenantBypass();
  }
}

/**
 * Platform Module Operations
 */

import { PLATFORM_MODULES } from '@kameleon/platform-types';

/**
 * Initialize platform modules from PLATFORM_MODULES catalog
 * Creates entries for any modules that don't exist yet
 */
export async function initializePlatformModules() {
  enableTenantBypass();
  try {
    const existingModules = await prisma.platformModule.findMany();
    const existingKeys = new Set(existingModules.map((m) => m.moduleKey));

    const newModules = PLATFORM_MODULES.filter((m) => !existingKeys.has(m.key));

    if (newModules.length > 0) {
      await prisma.platformModule.createMany({
        data: newModules.map((m) => ({
          moduleKey: m.key,
          enabled: true,
          status: m.status,
        })),
        skipDuplicates: true,
      });
    }

    return { initialized: newModules.length };
  } finally {
    disableTenantBypass();
  }
}

/**
 * Get all platform modules with their status
 */
export async function listPlatformModules() {
  enableTenantBypass();
  try {
    // Ensure modules are initialized
    await initializePlatformModules();

    const dbModules = await prisma.platformModule.findMany({
      orderBy: { moduleKey: 'asc' },
    });

    // Merge with PLATFORM_MODULES to get full metadata
    return dbModules.map((dbModule) => {
      const catalogModule = PLATFORM_MODULES.find((m) => m.key === dbModule.moduleKey);
      return {
        ...dbModule,
        key: dbModule.moduleKey, // Add 'key' field for frontend compatibility
        name: catalogModule?.name || dbModule.moduleKey,
        description: catalogModule?.description || '',
        icon: catalogModule?.icon || 'Boxes',
        isCore: catalogModule?.isCore || false,
        sortOrder: catalogModule?.sortOrder || 999,
      };
    }).sort((a, b) => a.sortOrder - b.sortOrder);
  } finally {
    disableTenantBypass();
  }
}

/**
 * Update platform module status (enable/disable)
 */
export async function updatePlatformModule(moduleKey: string, data: {
  enabled?: boolean;
  status?: string;
}) {
  enableTenantBypass();
  try {
    // Don't allow disabling core modules
    const catalogModule = PLATFORM_MODULES.find((m) => m.key === moduleKey);
    if (catalogModule?.isCore && data.enabled === false) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Cannot disable core modules. Core modules are required for platform operation.',
      });
    }

    const updated = await prisma.platformModule.upsert({
      where: { moduleKey },
      update: data,
      create: {
        moduleKey,
        enabled: data.enabled ?? true,
        status: data.status || 'active',
      },
    });

    return updated;
  } finally {
    disableTenantBypass();
  }
}

/**
 * Check if a specific module is enabled at platform level
 */
export async function isModuleEnabled(moduleKey: string): Promise<boolean> {
  enableTenantBypass();
  try {
    const module = await prisma.platformModule.findUnique({
      where: { moduleKey },
    });
    
    // If not in DB, assume enabled (will be created on first access)
    if (!module) return true;
    
    return module.enabled;
  } finally {
    disableTenantBypass();
  }
}

/**
 * Maintenance Mode Operations
 */

const MAINTENANCE_MODE_KEY = 'maintenance_mode';
const MAINTENANCE_MESSAGE_KEY = 'maintenance_message';

/**
 * Check if platform is in maintenance mode
 */
export async function isMaintenanceMode(): Promise<{
  enabled: boolean;
  message: string | null;
}> {
  enableTenantBypass();
  try {
    const settings = await prisma.platformSettings.findMany({
      where: {
        key: { in: [MAINTENANCE_MODE_KEY, MAINTENANCE_MESSAGE_KEY] },
      },
    });

    const modeValue = settings.find((s) => s.key === MAINTENANCE_MODE_KEY)?.value;
    const messageValue = settings.find((s) => s.key === MAINTENANCE_MESSAGE_KEY)?.value;

    return {
      enabled: modeValue === 'true',
      message: messageValue || null,
    };
  } finally {
    disableTenantBypass();
  }
}

/**
 * Toggle platform maintenance mode
 */
export async function setMaintenanceMode(enabled: boolean, message?: string) {
  enableTenantBypass();
  try {
    // Update or create maintenance_mode setting
    await prisma.platformSettings.upsert({
      where: { key: MAINTENANCE_MODE_KEY },
      update: { value: enabled.toString() },
      create: {
        key: MAINTENANCE_MODE_KEY,
        value: enabled.toString(),
        type: 'boolean',
        category: 'system',
        description: 'Enable platform-wide maintenance mode',
      },
    });

    // Update message if provided
    if (message !== undefined) {
      await prisma.platformSettings.upsert({
        where: { key: MAINTENANCE_MESSAGE_KEY },
        update: { value: message },
        create: {
          key: MAINTENANCE_MESSAGE_KEY,
          value: message,
          type: 'text',
          category: 'system',
          description: 'Custom message shown during maintenance mode',
        },
      });
    }

    return { enabled, message: message || null };
  } finally {
    disableTenantBypass();
  }
}

// ================================
// SuperAdmin Role Management
// ================================

/**
 * Get all roles for a tenant with full permission details
 */
export async function getTenantRolesWithPermissions(tenantId: string) {
  enableTenantBypass();
  try {
    const roles = await prisma.role.findMany({
      where: { tenantId },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
        _count: {
          select: { memberships: true },
        },
      },
      orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
    });
    return roles;
  } finally {
    disableTenantBypass();
  }
}

/**
 * Create a role in a tenant (SuperAdmin)
 */
export async function createTenantRole(
  tenantId: string,
  data: { name: string; description?: string }
) {
  enableTenantBypass();
  try {
    // Check if role name already exists
    const existing = await prisma.role.findFirst({
      where: { tenantId, name: data.name },
    });
    if (existing) {
      throw new Error(`Role '${data.name}' already exists in this tenant`);
    }

    const role = await prisma.role.create({
      data: {
        tenantId,
        name: data.name,
        description: data.description,
        isSystem: false,
      },
      include: {
        rolePermissions: { include: { permission: true } },
        _count: { select: { memberships: true } },
      },
    });
    return role;
  } finally {
    disableTenantBypass();
  }
}

/**
 * Update a role in a tenant (SuperAdmin)
 */
export async function updateTenantRole(
  tenantId: string,
  roleId: string,
  data: { name?: string; description?: string }
) {
  enableTenantBypass();
  try {
    const role = await prisma.role.findFirst({
      where: { id: roleId, tenantId },
    });
    if (!role) {
      throw new Error('Role not found');
    }
    if (role.isSystem) {
      throw new Error('System roles cannot be modified');
    }

    // Check name conflict
    if (data.name && data.name !== role.name) {
      const existing = await prisma.role.findFirst({
        where: { tenantId, name: data.name, NOT: { id: roleId } },
      });
      if (existing) {
        throw new Error(`Role '${data.name}' already exists in this tenant`);
      }
    }

    const updated = await prisma.role.update({
      where: { id: roleId },
      data: { name: data.name, description: data.description },
      include: {
        rolePermissions: { include: { permission: true } },
        _count: { select: { memberships: true } },
      },
    });
    return updated;
  } finally {
    disableTenantBypass();
  }
}

/**
 * Delete a role in a tenant (SuperAdmin)
 */
export async function deleteTenantRole(tenantId: string, roleId: string) {
  enableTenantBypass();
  try {
    const role = await prisma.role.findFirst({
      where: { id: roleId, tenantId },
      include: { _count: { select: { memberships: true } } },
    });
    if (!role) {
      throw new Error('Role not found');
    }
    if (role.isSystem) {
      throw new Error('System roles cannot be deleted');
    }
    if (role._count.memberships > 0) {
      throw new Error('Cannot delete role with active members');
    }

    await prisma.role.delete({ where: { id: roleId } });
    return { success: true };
  } finally {
    disableTenantBypass();
  }
}

/**
 * Assign permissions to a role (SuperAdmin)
 */
export async function assignPermissionsToRole(
  tenantId: string,
  roleId: string,
  permissions: { permissionId: string; scope: 'all' | 'own' | 'team' }[]
) {
  enableTenantBypass();
  try {
    const role = await prisma.role.findFirst({ where: { id: roleId, tenantId } });
    if (!role) {
      throw new Error('Role not found');
    }

    // Delete existing permissions
    await prisma.rolePermission.deleteMany({ where: { roleId } });

    // Add new permissions
    if (permissions.length > 0) {
      await prisma.rolePermission.createMany({
        data: permissions.map((p) => ({
          roleId,
          permissionId: p.permissionId,
          scope: p.scope,
        })),
      });
    }

    const updated = await prisma.role.findUnique({
      where: { id: roleId },
      include: {
        rolePermissions: { include: { permission: true } },
        _count: { select: { memberships: true } },
      },
    });
    return updated;
  } finally {
    disableTenantBypass();
  }
}

// ================================
// SuperAdmin User Groups Management
// ================================

/**
 * List all groups for a tenant (SuperAdmin)
 */
export async function listTenantGroups(tenantId: string) {
  enableTenantBypass();
  try {
    const groups = await prisma.userGroup.findMany({
      where: { tenantId },
      include: {
        _count: {
          select: { members: true, roleAssignments: true },
        },
      },
      orderBy: { name: 'asc' },
    });
    return groups;
  } finally {
    disableTenantBypass();
  }
}

/**
 * Get group details with members and roles (SuperAdmin)
 */
export async function getTenantGroup(tenantId: string, groupId: string) {
  enableTenantBypass();
  try {
    const group = await prisma.userGroup.findFirst({
      where: { id: groupId, tenantId },
      include: {
        members: {
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        },
        roleAssignments: {
          include: {
            role: { select: { id: true, name: true, description: true, isSystem: true } },
          },
        },
      },
    });
    if (!group) {
      throw new Error('Group not found');
    }
    return group;
  } finally {
    disableTenantBypass();
  }
}

/**
 * Create a group in a tenant (SuperAdmin)
 */
export async function createTenantGroup(
  tenantId: string,
  data: { name: string; description?: string; color?: string }
) {
  enableTenantBypass();
  try {
    const existing = await prisma.userGroup.findFirst({
      where: { tenantId, name: data.name },
    });
    if (existing) {
      throw new Error(`Group '${data.name}' already exists in this tenant`);
    }

    const group = await prisma.userGroup.create({
      data: {
        tenantId,
        name: data.name,
        description: data.description,
        color: data.color,
      },
      include: {
        _count: { select: { members: true, roleAssignments: true } },
      },
    });
    return group;
  } finally {
    disableTenantBypass();
  }
}

/**
 * Update a group (SuperAdmin)
 */
export async function updateTenantGroup(
  tenantId: string,
  groupId: string,
  data: { name?: string; description?: string; color?: string }
) {
  enableTenantBypass();
  try {
    const group = await prisma.userGroup.findFirst({
      where: { id: groupId, tenantId },
    });
    if (!group) {
      throw new Error('Group not found');
    }

    if (data.name && data.name !== group.name) {
      const existing = await prisma.userGroup.findFirst({
        where: { tenantId, name: data.name, NOT: { id: groupId } },
      });
      if (existing) {
        throw new Error(`Group '${data.name}' already exists in this tenant`);
      }
    }

    const updated = await prisma.userGroup.update({
      where: { id: groupId },
      data,
      include: {
        _count: { select: { members: true, roleAssignments: true } },
      },
    });
    return updated;
  } finally {
    disableTenantBypass();
  }
}

/**
 * Delete a group (SuperAdmin)
 */
export async function deleteTenantGroup(tenantId: string, groupId: string) {
  enableTenantBypass();
  try {
    const group = await prisma.userGroup.findFirst({ where: { id: groupId, tenantId } });
    if (!group) {
      throw new Error('Group not found');
    }
    await prisma.userGroup.delete({ where: { id: groupId } });
    return { success: true };
  } finally {
    disableTenantBypass();
  }
}

/**
 * Get tenant members for group assignment (SuperAdmin)
 */
export async function getTenantMembers(tenantId: string) {
  enableTenantBypass();
  try {
    const memberships = await prisma.membership.findMany({
      where: { tenantId, status: 'active' },
      include: {
        user: { select: { id: true, name: true, email: true } },
        role: { select: { id: true, name: true } },
      },
      orderBy: { user: { name: 'asc' } },
    });
    return memberships;
  } finally {
    disableTenantBypass();
  }
}

/**
 * Add members to a group (SuperAdmin)
 */
export async function addMembersToGroup(tenantId: string, groupId: string, userIds: string[]) {
  enableTenantBypass();
  try {
    const group = await prisma.userGroup.findFirst({ where: { id: groupId, tenantId } });
    if (!group) {
      throw new Error('Group not found');
    }

    // Verify users are tenant members
    const memberships = await prisma.membership.findMany({
      where: { tenantId, userId: { in: userIds } },
    });
    if (memberships.length !== userIds.length) {
      throw new Error('One or more users are not members of this tenant');
    }

    const result = await prisma.userGroupMembership.createMany({
      data: userIds.map((userId) => ({ groupId, userId })),
      skipDuplicates: true,
    });
    return { added: result.count };
  } finally {
    disableTenantBypass();
  }
}

/**
 * Remove members from a group (SuperAdmin)
 */
export async function removeMembersFromGroup(tenantId: string, groupId: string, userIds: string[]) {
  enableTenantBypass();
  try {
    const group = await prisma.userGroup.findFirst({ where: { id: groupId, tenantId } });
    if (!group) {
      throw new Error('Group not found');
    }
    const result = await prisma.userGroupMembership.deleteMany({
      where: { groupId, userId: { in: userIds } },
    });
    return { removed: result.count };
  } finally {
    disableTenantBypass();
  }
}

/**
 * Assign roles to a group (SuperAdmin)
 */
export async function assignRolesToGroup(tenantId: string, groupId: string, roleIds: string[]) {
  enableTenantBypass();
  try {
    const group = await prisma.userGroup.findFirst({ where: { id: groupId, tenantId } });
    if (!group) {
      throw new Error('Group not found');
    }

    // Verify roles belong to tenant
    const roles = await prisma.role.findMany({
      where: { tenantId, id: { in: roleIds } },
    });
    if (roles.length !== roleIds.length) {
      throw new Error('One or more roles do not belong to this tenant');
    }

    const result = await prisma.groupRoleAssignment.createMany({
      data: roleIds.map((roleId) => ({ groupId, roleId })),
      skipDuplicates: true,
    });
    return { assigned: result.count };
  } finally {
    disableTenantBypass();
  }
}

/**
 * Remove roles from a group (SuperAdmin)
 */
export async function removeRolesFromGroup(tenantId: string, groupId: string, roleIds: string[]) {
  enableTenantBypass();
  try {
    const group = await prisma.userGroup.findFirst({ where: { id: groupId, tenantId } });
    if (!group) {
      throw new Error('Group not found');
    }
    const result = await prisma.groupRoleAssignment.deleteMany({
      where: { groupId, roleId: { in: roleIds } },
    });
    return { removed: result.count };
  } finally {
    disableTenantBypass();
  }
}

/**
 * Repair Admin role permissions for a tenant
 * 
 * This function ensures the Admin role has all platform permissions assigned.
 * Use this to fix tenants created before the permission assignment fix.
 */
export async function repairTenantAdminPermissions(tenantId: string) {
  enableTenantBypass();
  try {
    // Find the Admin role for this tenant
    const adminRole = await prisma.role.findFirst({
      where: {
        tenantId,
        name: 'Admin',
      },
      include: {
        rolePermissions: true,
      },
    });

    if (!adminRole) {
      throw new Error('Admin role not found for this tenant');
    }

    // Get all platform permissions
    const platformPermissions = await prisma.permission.findMany({
      where: {
        module: 'platform',
      },
    });

    // Filter out permissions that are already assigned
    const existingPermissionIds = new Set(adminRole.rolePermissions.map((rp) => rp.permissionId));
    const missingPermissions = platformPermissions.filter(
      (p) => !existingPermissionIds.has(p.id)
    );

    // Assign missing permissions
    if (missingPermissions.length > 0) {
      await prisma.rolePermission.createMany({
        data: missingPermissions.map((permission) => ({
          roleId: adminRole.id,
          permissionId: permission.id,
          scope: 'all' as const,
        })),
        skipDuplicates: true,
      });
    }

    return {
      roleId: adminRole.id,
      roleName: adminRole.name,
      existingPermissions: existingPermissionIds.size,
      addedPermissions: missingPermissions.length,
      totalPlatformPermissions: platformPermissions.length,
    };
  } finally {
    disableTenantBypass();
  }
}

/**
 * Repair Admin role permissions for ALL tenants
 * 
 * Bulk operation to fix all tenants at once.
 */
export async function repairAllTenantsAdminPermissions() {
  enableTenantBypass();
  try {
    const tenants = await prisma.tenant.findMany({
      select: { id: true, name: true, slug: true },
    });

    const results = [];
    for (const tenant of tenants) {
      try {
        const result = await repairTenantAdminPermissions(tenant.id);
        results.push({
          tenantId: tenant.id,
          tenantSlug: tenant.slug,
          success: true,
          ...result,
        });
      } catch (error) {
        results.push({
          tenantId: tenant.id,
          tenantSlug: tenant.slug,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return {
      totalTenants: tenants.length,
      repaired: results.filter((r) => r.success && 'addedPermissions' in r && r.addedPermissions > 0).length,
      alreadyValid: results.filter((r) => r.success && 'addedPermissions' in r && r.addedPermissions === 0).length,
      failed: results.filter((r) => !r.success).length,
      results,
    };
  } finally {
    disableTenantBypass();
  }
}
