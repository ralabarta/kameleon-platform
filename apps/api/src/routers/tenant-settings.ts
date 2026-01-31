/**
 * Tenant Settings Router
 *
 * tRPC procedures for tenant-specific branding and configuration.
 */

import { z } from 'zod';
import { router, authedProcedure, permissionProcedure } from '../trpc';
import { PLATFORM_PERMISSIONS } from '@kameleon/platform-types';
import * as tenantSettingsService from '../services/tenant-settings.service';
import { TRPCError } from '@trpc/server';

/**
 * Zod schemas for input validation
 */

const updateTenantSettingsSchema = z.object({
  logoUrl: z.string().url().optional(),
  faviconUrl: z.string().url().optional(),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  description: z.string().optional(),
  timezone: z.string().optional(),
  dateFormat: z.string().optional(),
  timeFormat: z.string().optional(),
  allowSelfSignup: z.boolean().optional(),
  requireEmailVerification: z.boolean().optional(),
  customFields: z.record(z.any()).optional(),
});

/**
 * Tenant Settings Router
 */
export const tenantSettingsRouter = router({
  /**
   * Get current tenant settings
   *
   * Any authenticated user can view tenant settings
   */
  getTenantSettings: authedProcedure.query(async ({ ctx }) => {
    if (!ctx.tenant) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Tenant context required',
      });
    }

    return await tenantSettingsService.getTenantSettings(ctx.tenant.tenantId);
  }),

  /**
   * Update tenant settings
   *
   * Requires: platform.tenant.settings.edit permission
   */
  updateTenantSettings: permissionProcedure(
    PLATFORM_PERMISSIONS.TENANT_SETTINGS_EDIT
  )
    .input(updateTenantSettingsSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.tenant) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant context required',
        });
      }

      return await tenantSettingsService.updateTenantSettings(
        ctx.tenant.tenantId,
        input
      );
    }),
});
