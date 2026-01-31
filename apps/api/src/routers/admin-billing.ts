
import { z } from 'zod';
import { router, superAdminProcedure } from '../trpc';
import { billingService } from '../services/billing.service';

export const adminBillingRouter = router({
  /**
   * List all plans
   */
  getPlans: superAdminProcedure.query(async ({ ctx }) => {
    return ctx.prisma.subscriptionPlan.findMany({
      orderBy: { sortOrder: 'asc' },
    });
  }),

  /**
   * Create a new plan
   */
  createPlan: superAdminProcedure
    .input(z.object({
      key: z.string().min(3),
      name: z.string().min(2),
      description: z.string().optional(),
      priceMonthly: z.number().min(0),
      priceYearly: z.number().min(0),
      maxUsers: z.number().int().min(1),
      maxProjects: z.number().int().min(1),
      features: z.any().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      // 1. Create product/prices and prices in Stripe
      const stripeData = await billingService.createStripeProduct(
        input.name,
        input.priceMonthly,
        input.priceYearly
      );

      // 2. Save to DB
      return ctx.prisma.subscriptionPlan.create({
        data: {
          key: input.key,
          name: input.name,
          description: input.description,
          priceMonthly: input.priceMonthly,
          priceYearly: input.priceYearly,
          maxUsers: input.maxUsers,
          maxProjects: input.maxProjects,
          features: input.features ?? {},
          stripeProductId: stripeData.productId,
          stripeMonthlyPriceId: stripeData.monthlyPriceId,
          stripeYearlyPriceId: stripeData.yearlyPriceId,
          isActive: true,
        },
      });
    }),

  /**
   * Update plan details
   */
  updatePlan: superAdminProcedure
    .input(z.object({
      id: z.string().uuid(),
      name: z.string().optional(),
      description: z.string().optional(),
      isActive: z.boolean().optional(),
      sortOrder: z.number().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      // Note: Changing price/key is complex with Stripe (needs new price object), 
      // so for MVP we only allow updating metadata.
      // Full implementation would handle price migration.

      return ctx.prisma.subscriptionPlan.update({
        where: { id: input.id },
        data: {
          name: input.name,
          description: input.description,
          isActive: input.isActive,
          sortOrder: input.sortOrder,
        },
      });
    }),
});
