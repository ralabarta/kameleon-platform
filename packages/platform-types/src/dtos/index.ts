/**
 * Data Transfer Objects (DTOs)
 *
 * Type definitions for data transferred between client and server.
 * These are separate from Prisma models to avoid exposing internal details.
 */

import { z } from 'zod';
import { MembershipStatus, SubscriptionStatus, PermissionScope } from '../enums';

// ================================
// Tenant DTOs
// ================================

export const TenantSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(2).max(63),
  name: z.string().min(1).max(255),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type TenantDTO = z.infer<typeof TenantSchema>;

// ================================
// User DTOs
// ================================

export const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string().min(1).max(255),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type UserDTO = z.infer<typeof UserSchema>;

// ================================
// Membership DTOs
// ================================

export const MembershipSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  userId: z.string().uuid(),
  roleId: z.string().uuid().nullable(),
  status: z.nativeEnum(MembershipStatus),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type MembershipDTO = z.infer<typeof MembershipSchema>;

export const MembershipWithUserSchema = MembershipSchema.extend({
  user: UserSchema,
  role: z
    .object({
      id: z.string().uuid(),
      name: z.string(),
    })
    .nullable(),
});

export type MembershipWithUserDTO = z.infer<typeof MembershipWithUserSchema>;

// ================================
// Role DTOs
// ================================

export const RoleSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  name: z.string().min(1).max(100),
  description: z.string().max(500).nullable(),
  isSystem: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type RoleDTO = z.infer<typeof RoleSchema>;

export const RoleWithPermissionsSchema = RoleSchema.extend({
  permissions: z.array(
    z.object({
      id: z.string().uuid(),
      key: z.string(),
      description: z.string(),
      scope: z.nativeEnum(PermissionScope),
    })
  ),
});

export type RoleWithPermissionsDTO = z.infer<typeof RoleWithPermissionsSchema>;

// ================================
// Permission DTOs
// ================================

export const PermissionSchema = z.object({
  id: z.string().uuid(),
  key: z.string(),
  description: z.string(),
  module: z.string(),
  scopeSupport: z.array(z.string()),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type PermissionDTO = z.infer<typeof PermissionSchema>;

// ================================
// Subscription DTOs
// ================================

export const SubscriptionSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  planKey: z.string(),
  status: z.nativeEnum(SubscriptionStatus),
  maxUsers: z.number().nullable(),
  maxProjects: z.number().nullable(),
  allowedModules: z.array(z.string()),
  renewalDate: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type SubscriptionDTO = z.infer<typeof SubscriptionSchema>;

// ================================
// TenantModule DTOs
// ================================

export const TenantModuleSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  moduleKey: z.string(),
  enabled: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type TenantModuleDTO = z.infer<typeof TenantModuleSchema>;

// ================================
// AuditLog DTOs
// ================================

export const AuditLogSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  userId: z.string().uuid().nullable(),
  action: z.string(),
  entityType: z.string(),
  entityId: z.string().uuid().nullable(),
  before: z.any().nullable(),
  after: z.any().nullable(),
  requestId: z.string(),
  ipAddress: z.string().nullable(),
  userAgent: z.string().nullable(),
  timestamp: z.date(),
});

export type AuditLogDTO = z.infer<typeof AuditLogSchema>;
