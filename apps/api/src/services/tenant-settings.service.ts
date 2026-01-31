/**
 * Tenant Settings Service
 *
 * Business logic for tenant-specific branding and configuration.
 */

import { prisma } from '@kameleon/db';
import { TRPCError } from '@trpc/server';

/**
 * Get tenant settings
 */
export async function getTenantSettings(tenantId: string) {
  const settings = await prisma.tenantSettings.findUnique({
    where: { tenantId },
  });

  // If settings don't exist, create default settings
  if (!settings) {
    return await prisma.tenantSettings.create({
      data: {
        tenantId,
        // Defaults are set by schema
      },
    });
  }

  return settings;
}

/**
 * Update tenant settings
 */
export async function updateTenantSettings(
  tenantId: string,
  data: {
    logoUrl?: string;
    faviconUrl?: string;
    primaryColor?: string;
    secondaryColor?: string;
    description?: string;
    timezone?: string;
    dateFormat?: string;
    timeFormat?: string;
    allowSelfSignup?: boolean;
    requireEmailVerification?: boolean;
    customFields?: object;
  }
) {
  // Validate color format if provided
  if (data.primaryColor && !/^#[0-9A-Fa-f]{6}$/.test(data.primaryColor)) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Primary color must be a valid hex color (e.g., #3b82f6)',
    });
  }

  if (data.secondaryColor && !/^#[0-9A-Fa-f]{6}$/.test(data.secondaryColor)) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Secondary color must be a valid hex color (e.g., #8b5cf6)',
    });
  }

  // Upsert settings
  const settings = await prisma.tenantSettings.upsert({
    where: { tenantId },
    update: data,
    create: {
      tenantId,
      ...data,
    },
  });

  return settings;
}
