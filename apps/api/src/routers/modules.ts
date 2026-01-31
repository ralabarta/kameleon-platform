/**
 * Modules Router
 *
 * tRPC procedures for module management.
 * Handles listing, enabling, and disabling modules for tenants.
 */

import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure, permissionProcedure } from '../trpc';
import { moduleService } from '../services/module.service';
import { subscriptionService } from '../services/subscription.service';
import { PLATFORM_PERMISSIONS } from '@kameleon/platform-types';
import { AuditContext } from '../helpers/audit.helper';
import { Context } from '../trpc';

function getAuditContext(ctx: Context): AuditContext {
  if (!ctx.tenant || !ctx.auth?.user) {
    throw new Error('Missing context for audit');
  }
  return {
    tenantId: ctx.tenant.tenantId,
    userId: ctx.auth.user.id,
    requestId: ctx.requestId,
    ipAddress: ctx.request.ip,
    userAgent: ctx.request.userAgent,
  };
}

/**
 * Modules Router
 */
export const modulesRouter = router({
  /**
   * List all available modules with their enabled status
   *
   * Shows all platform modules and whether they're enabled for this tenant.
   */
  listAvailable: authedProcedure.query(async ({ ctx }) => {
    if (!ctx.tenant) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Tenant context required',
      });
    }

    // Get plan's allowed modules
    const allowedModules = ctx.tenant.plan?.allowedModules || [];

    return moduleService.listAvailableModules(ctx.tenant.tenantId, allowedModules);
  }),

  /**
   * List only enabled modules for navigation
   */
  listEnabled: authedProcedure.query(async ({ ctx }) => {
    if (!ctx.tenant) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Tenant context required',
      });
    }

    return moduleService.listEnabledModules(ctx.tenant.tenantId);
  }),

  /**
   * Get modules for navigation menu
   */
  getNavigationModules: authedProcedure.query(async ({ ctx }) => {
    if (!ctx.tenant) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Tenant context required',
      });
    }

    return moduleService.getNavigationModules(ctx.tenant.tenantId);
  }),

  /**
   * Enable a module
   *
   * Requires: platform.module.manage permission
   */
  enable: permissionProcedure(PLATFORM_PERMISSIONS.MODULE_MANAGE)
    .input(
      z.object({
        moduleKey: z.string().min(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      const allowedModules = ctx.tenant.plan?.allowedModules || [];

      try {
        await moduleService.enableModule(
          ctx.tenant.tenantId,
          input.moduleKey,
          allowedModules,
          getAuditContext(ctx)
        );

        return { success: true, moduleKey: input.moduleKey };
      } catch (error) {
        console.error('[modules.enable] Error:', error);
        
        if (error instanceof Error) {
          if (error.message.includes('not available in your current plan')) {
            throw new TRPCError({
              code: 'FORBIDDEN',
              message: error.message,
            });
          }
          if (error.message.includes('already enabled')) {
            throw new TRPCError({
              code: 'CONFLICT',
              message: error.message,
            });
          }
          if (error.message.includes('not found')) {
            throw new TRPCError({
              code: 'NOT_FOUND',
              message: error.message,
            });
          }
          // Pass through the actual error message
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error.message || 'Failed to enable module',
          });
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to enable module',
        });
      }
    }),

  /**
   * Disable a module
   *
   * Requires: platform.module.manage permission
   */
  disable: permissionProcedure(PLATFORM_PERMISSIONS.MODULE_MANAGE)
    .input(
      z.object({
        moduleKey: z.string().min(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      try {
        await moduleService.disableModule(ctx.tenant.tenantId, input.moduleKey, getAuditContext(ctx));

        return { success: true, moduleKey: input.moduleKey };
      } catch (error) {
        if (error instanceof Error) {
          if (error.message.includes('cannot be disabled')) {
            throw new TRPCError({
              code: 'FORBIDDEN',
              message: error.message,
            });
          }
          if (error.message.includes('not enabled')) {
            throw new TRPCError({
              code: 'NOT_FOUND',
              message: error.message,
            });
          }
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to disable module',
        });
      }
    }),

  /**
   * Check if a module is enabled
   */
  isEnabled: authedProcedure
    .input(
      z.object({
        moduleKey: z.string().min(1),
      })
    )
    .query(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      const isEnabled = await moduleService.isModuleEnabled(
        ctx.tenant.tenantId,
        input.moduleKey
      );

      return { moduleKey: input.moduleKey, isEnabled };
    }),

  /**
   * Get subscription details
   */
  getSubscription: authedProcedure.query(async ({ ctx }) => {
    if (!ctx.tenant) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Tenant context required',
      });
    }

    const subscription = await subscriptionService.getSubscription(
      ctx.tenant.tenantId
    );

    if (!subscription) {
      return null;
    }

    return {
      planKey: subscription.planKey,
      planName: subscription.plan.name,
      planDescription: subscription.plan.description,
      status: subscription.status,
      limits: {
        maxUsers: subscription.maxUsers,
        maxProjects: subscription.maxProjects,
      },
      usage: subscription.usage,
      allowedModules: subscription.allowedModules,
      renewalDate: subscription.renewalDate,
    };
  }),

  /**
   * Get available plans
   */
  getPlans: authedProcedure.query(() => {
    return subscriptionService.getAvailablePlans();
  }),
});
