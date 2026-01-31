/**
 * Subscription Service
 *
 * Business logic for subscription and plan management.
 */

import { prisma } from '@kameleon/db';
import {
  PLATFORM_PLANS,
  getPlanByKey,
  getDefaultPlan,
  type PlanDefinition,
} from '@kameleon/platform-types';

/**
 * Subscription with plan details
 */
export interface SubscriptionDetails {
  id: string;
  tenantId: string;
  planKey: string;
  plan: PlanDefinition;
  status: string;
  maxUsers: number | null;
  maxProjects: number | null;
  allowedModules: string[];
  renewalDate: Date | null;
  usage: {
    users: number;
    projects: number;
  };
}

/**
 * Plan limit check result
 */
export interface PlanLimitResult {
  allowed: boolean;
  reason?: string;
  current: number;
  limit: number | null;
}

/**
 * Subscription service
 */
export const subscriptionService = {
  /**
   * Get subscription details for a tenant
   */
  async getSubscription(tenantId: string): Promise<SubscriptionDetails | null> {
    const subscription = await prisma.subscription.findUnique({
      where: { tenantId },
    });

    if (!subscription) {
      return null;
    }

    const plan = getPlanByKey(subscription.planKey ?? 'free') || getDefaultPlan();

    // Get current usage
    const [userCount, projectCount] = await Promise.all([
      prisma.membership.count({
        where: { tenantId, status: 'active' },
      }),
      // Projects table doesn't exist yet, return 0
      Promise.resolve(0),
    ]);

    return {
      id: subscription.id,
      tenantId: subscription.tenantId,
      planKey: subscription.planKey ?? 'free',
      plan,
      status: subscription.status,
      maxUsers: subscription.maxUsers,
      maxProjects: subscription.maxProjects,
      allowedModules: subscription.allowedModules,
      renewalDate: subscription.renewalDate,
      usage: {
        users: userCount,
        projects: projectCount,
      },
    };
  },

  /**
   * Check if tenant can add more users
   */
  async checkUserLimit(tenantId: string): Promise<PlanLimitResult> {
    const subscription = await prisma.subscription.findUnique({
      where: { tenantId },
    });

    if (!subscription) {
      // No subscription = use default plan limits
      const defaultPlan = getDefaultPlan();
      const currentUsers = await prisma.membership.count({
        where: { tenantId, status: 'active' },
      });

      return {
        allowed: currentUsers < defaultPlan.maxUsers,
        current: currentUsers,
        limit: defaultPlan.maxUsers,
        reason:
          currentUsers >= defaultPlan.maxUsers
            ? `User limit (${defaultPlan.maxUsers}) reached. Please upgrade your plan.`
            : undefined,
      };
    }

    const currentUsers = await prisma.membership.count({
      where: { tenantId, status: 'active' },
    });

    const maxUsers = subscription.maxUsers ?? Infinity;
    return {
      allowed: currentUsers < maxUsers,
      current: currentUsers,
      limit: subscription.maxUsers,
      reason:
        currentUsers >= maxUsers
          ? `User limit (${subscription.maxUsers}) reached. Please upgrade your plan.`
          : undefined,
    };
  },

  /**
   * Check if tenant can create more projects
   */
  async checkProjectLimit(tenantId: string): Promise<PlanLimitResult> {
    const subscription = await prisma.subscription.findUnique({
      where: { tenantId },
    });

    // Projects table doesn't exist yet, always allow
    const currentProjects = 0;

    if (!subscription) {
      const defaultPlan = getDefaultPlan();
      return {
        allowed: currentProjects < defaultPlan.maxProjects,
        current: currentProjects,
        limit: defaultPlan.maxProjects,
        reason:
          currentProjects >= defaultPlan.maxProjects
            ? `Project limit (${defaultPlan.maxProjects}) reached. Please upgrade.`
            : undefined,
      };
    }

    const maxProjects = subscription.maxProjects ?? Infinity;
    return {
      allowed: currentProjects < maxProjects,
      current: currentProjects,
      limit: subscription.maxProjects,
      reason:
        currentProjects >= maxProjects
          ? `Project limit (${subscription.maxProjects}) reached. Please upgrade.`
          : undefined,
    };
  },

  /**
   * Create or update subscription for a tenant
   */
  async updateSubscription(
    tenantId: string,
    planKey: string
  ): Promise<SubscriptionDetails> {
    const plan = getPlanByKey(planKey);
    if (!plan) {
      throw new Error(`Plan '${planKey}' not found`);
    }

    const now = new Date();
    const renewalDate = new Date(now);
    renewalDate.setMonth(renewalDate.getMonth() + 1);

    const subscription = await prisma.subscription.upsert({
      where: { tenantId },
      create: {
        tenantId,
        planKey,
        status: 'active',
        maxUsers: plan.maxUsers,
        maxProjects: plan.maxProjects,
        allowedModules: plan.allowedModules,
        renewalDate,
      },
      update: {
        planKey,
        maxUsers: plan.maxUsers,
        maxProjects: plan.maxProjects,
        allowedModules: plan.allowedModules,
      },
    });

    const [userCount] = await Promise.all([
      prisma.membership.count({
        where: { tenantId, status: 'active' },
      }),
    ]);

    return {
      id: subscription.id,
      tenantId: subscription.tenantId,
      planKey: subscription.planKey ?? 'free',
      plan,
      status: subscription.status,
      maxUsers: subscription.maxUsers,
      maxProjects: subscription.maxProjects,
      allowedModules: subscription.allowedModules,
      renewalDate: subscription.renewalDate,
      usage: {
        users: userCount,
        projects: 0,
      },
    };
  },

  /**
   * Get all available plans
   */
  getAvailablePlans(): PlanDefinition[] {
    return PLATFORM_PLANS;
  },

  /**
   * Create default subscription for new tenant
   */
  async createDefaultSubscription(tenantId: string): Promise<void> {
    const defaultPlan = getDefaultPlan();
    await this.updateSubscription(tenantId, defaultPlan.key);
  },
};
