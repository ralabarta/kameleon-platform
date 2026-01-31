/**
 * @kameleon/platform-types
 *
 * Shared types, DTOs, enums, and constants for Kameleon Platform
 */

// Permissions (includes PermissionScope type)
export * from './permissions';

// Enums (exclude PermissionScope to avoid conflict with permissions.ts)
export {
  MembershipStatus,
  SubscriptionStatus,
  MODULE_KEYS,
  type ModuleKey,
  PLAN_KEYS,
  type PlanKey,
} from './enums';

// DTOs
export * from './dtos';

// Events
export * from './events';

// Module manifest (uses PermissionScope from permissions.ts)
export * from './module-manifest';
