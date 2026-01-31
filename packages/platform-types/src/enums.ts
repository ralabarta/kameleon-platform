/**
 * Shared Enums
 *
 * These enums mirror the Prisma schema enums and are used
 * throughout the application for type safety.
 */

/**
 * Membership status enum
 */
export enum MembershipStatus {
  INVITED = 'invited',
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
}

/**
 * Subscription status enum
 */
export enum SubscriptionStatus {
  TRIAL = 'trial',
  ACTIVE = 'active',
  PAST_DUE = 'past_due',
  CANCELED = 'canceled',
}

/**
 * Permission scope enum
 */
export enum PermissionScope {
  ALL = 'all',
  OWN = 'own',
  TEAM = 'team',
}

/**
 * Module keys
 */
export const MODULE_KEYS = {
  PLATFORM: 'platform',
  PROJECTS: 'projects',
  CRM: 'crm',
  INVENTORY: 'inventory',
} as const;

export type ModuleKey = (typeof MODULE_KEYS)[keyof typeof MODULE_KEYS];

/**
 * Plan keys
 */
export const PLAN_KEYS = {
  STARTER: 'starter',
  PROFESSIONAL: 'professional',
  ENTERPRISE: 'enterprise',
} as const;

export type PlanKey = (typeof PLAN_KEYS)[keyof typeof PLAN_KEYS];
