/**
 * Tenant Router
 *
 * tRPC procedures for tenant management.
 */

import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, publicProcedure, tenantProcedure, authedProcedure } from '../trpc';
import { TenantSchema as _TenantSchema } from '@kameleon/platform-types';

/**
 * Tenant router
 */
export const tenantRouter = router({
  /**
   * Create a new tenant
   *
   * Restricted to super-admins only.
   * For MVP, this is used for initial tenant setup.
   */
  create: publicProcedure
    .input(
      z.object({
        apiKey: z.string().min(1, 'API key is required'),
        slug: z
          .string()
          .min(2)
          .max(63)
          .regex(/^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/),
        name: z.string().min(1).max(255),
        adminEmail: z.string().email(),
        adminName: z.string().min(1).max(255),
        adminPassword: z.string().min(8),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Validate API key
      const validApiKey = process.env.TENANT_CREATION_API_KEY;

      if (!validApiKey) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Tenant creation is not configured. Please contact support.',
        });
      }

      if (input.apiKey !== validApiKey) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Invalid API key. Tenant creation is restricted.',
        });
      }

      // Check if slug is already taken
      const existing = await ctx.prisma.tenant.findUnique({
        where: { slug: input.slug },
      });

      if (existing) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: `Tenant slug "${input.slug}" is already taken.`,
        });
      }

      // Check if email is already registered
      const existingUser = await ctx.prisma.user.findUnique({
        where: { email: input.adminEmail },
      });

      if (existingUser) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: `Email "${input.adminEmail}" is already registered.`,
        });
      }

      // Create tenant, user, role, and membership in a transaction
      const result = await ctx.prisma.$transaction(async (tx) => {
        // 1. Create tenant
        const tenant = await tx.tenant.create({
          data: {
            slug: input.slug,
            name: input.name,
          },
        });

        // 2. Create admin user
        // Hash password securely with bcrypt
        const bcrypt = await import('bcrypt');
        const hashedPassword = await bcrypt.hash(input.adminPassword, 10);

        const user = await tx.user.create({
          data: {
            email: input.adminEmail,
            name: input.adminName,
            hashedPassword,
          },
        });

        // 3. Create Admin role
        const adminRole = await tx.role.create({
          data: {
            tenantId: tenant.id,
            name: 'Admin',
            description: 'Full administrative access',
            isSystem: true,
          },
        });

        // 4. Assign all platform permissions to Admin role
        const platformPermissions = await tx.permission.findMany({
          where: { module: 'platform' },
        });

        await tx.rolePermission.createMany({
          data: platformPermissions.map((perm) => ({
            roleId: adminRole.id,
            permissionId: perm.id,
            scope: 'all',
          })),
        });

        // 5. Create membership
        await tx.membership.create({
          data: {
            tenantId: tenant.id,
            userId: user.id,
            roleId: adminRole.id,
            status: 'active',
          },
        });

        // 6. Create default subscription
        await tx.subscription.create({
          data: {
            tenantId: tenant.id,
            planKey: 'professional',
            status: 'trial',
            maxUsers: 50,
            maxProjects: 100,
            allowedModules: ['platform', 'projects'],
          },
        });

        // 7. Enable platform module
        await tx.tenantModule.create({
          data: {
            tenantId: tenant.id,
            moduleKey: 'platform',
            enabled: true,
          },
        });

        return { tenant, user };
      });

      return {
        tenant: {
          id: result.tenant.id,
          slug: result.tenant.slug,
          name: result.tenant.name,
        },
        message: `Tenant created successfully. Access at: http://${input.slug}.localhost:3000`,
      };
    }),

  /**
   * Get current tenant information
   *
   * Returns the tenant for the current request context.
   */
  getCurrent: tenantProcedure.query(async ({ ctx }) => {
    const tenant = await ctx.prisma.tenant.findUnique({
      where: { id: ctx.tenant.tenantId },
      include: {
        subscription: true,
        tenantModules: {
          where: { enabled: true },
        },
      },
    });

    if (!tenant) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Tenant not found.',
      });
    }

    return {
      id: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
      subscription: tenant.subscription,
      enabledModules: tenant.tenantModules.map((m) => m.moduleKey),
      createdAt: tenant.createdAt,
      updatedAt: tenant.updatedAt,
    };
  }),

  /**
   * List user's tenants
   *
   * Returns all tenants the current user belongs to.
   * Requires authentication.
   */
  listMyTenants: authedProcedure.query(async ({ ctx: _ctx }) => {
    // TODO: Implement when auth is ready
    // For now, return empty array
    return [];

    /*
    const memberships = await ctx.prisma.membership.findMany({
      where: {
        userId: ctx.auth.userId,
        status: 'active',
      },
      include: {
        tenant: true,
        role: true,
      },
    });

    return memberships.map((m) => ({
      tenant: {
        id: m.tenant.id,
        slug: m.tenant.slug,
        name: m.tenant.name,
      },
      role: m.role ? {
        id: m.role.id,
        name: m.role.name,
      } : null,
    }));
    */
  }),

  /**
   * Update tenant info (name, slug)
   *
   * Requires: platform.tenant.settings.edit permission (admin only)
   */
  updateTenantInfo: authedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(255).optional(),
        slug: z
          .string()
          .min(2)
          .max(63)
          .regex(/^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/)
          .optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      // Check if user has admin permission
      const { prisma } = await import('@kameleon/db');
      const membership = await prisma.membership.findFirst({
        where: {
          userId: ctx.session?.user?.id,
          tenantId: ctx.tenant.tenantId,
          status: 'active',
        },
        include: {
          role: {
            include: {
              rolePermissions: {
                include: {
                  permission: true,
                },
              },
            },
          },
        },
      });

      const hasAdminPermission = membership?.role?.rolePermissions?.some(
        (rp) => rp.permission.key === 'platform.tenant.settings.edit'
      );

      if (!hasAdminPermission) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only tenant administrators can update tenant information',
        });
      }

      // If slug is being changed, check if it's unique
      if (input.slug) {
        const existing = await prisma.tenant.findFirst({
          where: {
            slug: input.slug,
            id: { not: ctx.tenant.tenantId },
          },
        });

        if (existing) {
          throw new TRPCError({
            code: 'CONFLICT',
            message: `Slug "${input.slug}" is already taken.`,
          });
        }
      }

      // Update tenant
      const updated = await prisma.tenant.update({
        where: { id: ctx.tenant.tenantId },
        data: {
          ...(input.name && { name: input.name }),
          ...(input.slug && { slug: input.slug }),
        },
      });

      return {
        id: updated.id,
        name: updated.name,
        slug: updated.slug,
        message: input.slug
          ? `Tenant updated. New URL: http://${updated.slug}.localhost:3000`
          : 'Tenant updated successfully',
      };
    }),

  /**
   * Check if tenant name or slug is available
   *
   * Public endpoint for checking availability before creating/updating
   */
  checkTenantAvailability: authedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(255).optional(),
        slug: z
          .string()
          .min(2)
          .max(63)
          .regex(/^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/)
          .optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const { prisma } = await import('@kameleon/db');

      const results: { nameAvailable: boolean; slugAvailable: boolean } = {
        nameAvailable: true,
        slugAvailable: true,
      };

      // Check name availability (case-insensitive)
      if (input.name) {
        const existingByName = await prisma.tenant.findFirst({
          where: {
            name: { equals: input.name, mode: 'insensitive' },
            // Exclude current tenant if in tenant context
            ...(ctx.tenant && { id: { not: ctx.tenant.tenantId } }),
          },
        });
        results.nameAvailable = !existingByName;
      }

      // Check slug availability
      if (input.slug) {
        const existingBySlug = await prisma.tenant.findFirst({
          where: {
            slug: input.slug,
            // Exclude current tenant if in tenant context
            ...(ctx.tenant && { id: { not: ctx.tenant.tenantId } }),
          },
        });
        results.slugAvailable = !existingBySlug;
      }

      return results;
    }),
});
