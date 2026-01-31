/**
 * Billing Router
 *
 * tRPC procedures for billing operations.
 * Currently DISABLED - returns mock data until Stripe is configured.
 */


import { z } from 'zod';
import { router, tenantProcedure, permissionProcedure } from '../trpc';
import { billingService, isBillingEnabled } from '../services/billing.service';
import { PLATFORM_PERMISSIONS } from '@kameleon/platform-types';
import { TRPCError } from '@trpc/server';

export const billingRouter = router({
  /**
   * Check if billing is enabled
   */
  isEnabled: tenantProcedure.query(() => {
    return {
      enabled: isBillingEnabled(),
      message: isBillingEnabled()
        ? 'Stripe billing is active'
        : 'Billing is disabled. Configure STRIPE_SECRET_KEY to enable.',
    };
  }),

  /**
   * Get available plans
   */
  getPlans: tenantProcedure.query(async ({ ctx }) => {
    const plans = await ctx.prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });

    return plans.map((plan) => ({
      id: plan.key,  // Use key as ID for frontend compatibility or uuid
      uuid: plan.id,
      name: plan.name,
      description: plan.description,
      priceMonthly: plan.priceMonthly?.toNumber() || 0,
      priceYearly: plan.priceYearly?.toNumber() || 0,
      features: plan.features,
      available: isBillingEnabled(),
    }));
  }),

  /**
   * Get current subscription
   */
  getSubscription: tenantProcedure.query(async ({ ctx }) => {
    const subscription = await billingService.getSubscription(ctx.tenant.tenantId);

    return {
      ...subscription,
      billingEnabled: isBillingEnabled(),
    };
  }),

  /**
   * Create checkout session for upgrade
   */
  createCheckout: permissionProcedure(PLATFORM_PERMISSIONS.TENANT_SETTINGS_EDIT)
    .input(
      z.object({
        planKey: z.string(), // changed from planId enum to dynamic string
        interval: z.enum(['monthly', 'yearly']).default('monthly'),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!isBillingEnabled()) {
        throw new TRPCError({
          code: 'PRECONDITION_FAILED',
          message: 'Billing is not configured. Contact administrator.',
        });
      }

      // Find plan in DB
      const plan = await ctx.prisma.subscriptionPlan.findUnique({
        where: { key: input.planKey },
      });

      if (!plan) {
         throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Plan not found',
        });
      }

      const priceId = input.interval === 'monthly' ? plan.stripeMonthlyPriceId : plan.stripeYearlyPriceId;

      if (!priceId) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'This plan configuration is not available for purchase',
        });
      }

      if (!ctx.auth?.user) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User not authenticated',
        });
      }

      const session = await billingService.createCheckoutSession({
        tenantId: ctx.tenant.tenantId,
        userId: ctx.auth.user.id,
        userEmail: ctx.auth.user.email,
        priceId: priceId,
        successUrl: `${process.env.NEXT_PUBLIC_APP_URL}/settings/billing?success=true`,
        cancelUrl: `${process.env.NEXT_PUBLIC_APP_URL}/settings/billing?canceled=true`,
      });

      return session;
    }),

  /**
   * Create customer portal session
   */
  createPortalSession: permissionProcedure(PLATFORM_PERMISSIONS.TENANT_SETTINGS_EDIT)
    .mutation(async ({ ctx }) => {
      if (!isBillingEnabled()) {
        return {
          url: '/settings/billing',
          message: 'Billing not configured',
        };
      }

      const session = await billingService.createPortalSession({
        tenantId: ctx.tenant.tenantId,
        returnUrl: `${process.env.NEXT_PUBLIC_APP_URL}/settings/billing`,
      });

      return session;
    }),
});
