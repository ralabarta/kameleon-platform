/**
 * Billing Service
 *
 * Integration with Stripe for subscription management.
 * Supports dynamic configuration from database.
 */

import { TRPCError } from '@trpc/server';
import { logger } from '../lib/logger';
import Stripe from 'stripe';
import { prisma } from '@kameleon/db';
import { platformSettingsService } from './platform-settings.service';

// Stripe client - will be initialized dynamically
let stripe: Stripe | null = null;
let currentSecretKey: string | null = null;

/**
 * Get or initialize Stripe client with current configuration
 */
async function getStripeClient(): Promise<Stripe | null> {
  const config = await platformSettingsService.getStripeConfig();
  
  // If no key configured, check env fallback
  const secretKey = config.secretKey || process.env.STRIPE_SECRET_KEY;
  
  if (!secretKey) {
    return null;
  }
  
  // Reinitialize if key changed
  if (secretKey !== currentSecretKey) {
    stripe = new Stripe(secretKey, {
      typescript: true,
    });
    currentSecretKey = secretKey;
    logger.info({ mode: config.mode }, 'Stripe client initialized');
  }
  
  return stripe;
}

/**
 * Check if billing is enabled (async version)
 */
export async function isBillingEnabledAsync(): Promise<boolean> {
  const config = await platformSettingsService.getStripeConfig();
  return config.enabled || !!process.env.STRIPE_SECRET_KEY;
}

/**
 * Check if billing is enabled (sync version - uses env only)
 */
export function isBillingEnabled(): boolean {
  // Sync check uses env var only; for dynamic check use isBillingEnabledAsync
  return !!process.env.STRIPE_SECRET_KEY;
}

/**
 * Billing service implementation
 */
export class BillingService {
  private enabled: boolean;

  constructor() {
    // Initial check from env (will be updated dynamically)
    this.enabled = isBillingEnabled();

    if (!this.enabled) {
      logger.warn('Stripe not configured - billing features disabled (checking DB on first use)');
    }
  }

  /**
   * Ensure Stripe is available, updating enabled status
   */
  private async ensureStripe(): Promise<Stripe | null> {
    const client = await getStripeClient();
    this.enabled = !!client;
    return client;
  }


  /**
   * Get or create Stripe customer for a tenant
   */
  async getOrCreateCustomer(tenantId: string): Promise<string> {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { id: true, stripeCustomerId: true, name: true, slug: true },
    });

    if (!tenant) throw new Error('Tenant not found');

    if (tenant.stripeCustomerId) {
      return tenant.stripeCustomerId;
    }

    const stripeClient = await this.ensureStripe();
    if (!stripeClient) {
        return `mock_cus_${tenantId}`;
    }

    // Create new customer in Stripe
    const customer = await stripeClient.customers.create({
      name: tenant.name,
      metadata: {
        tenantId: tenant.id,
        tenantSlug: tenant.slug,
      },
    });

    // Save to DB
    await prisma.tenant.update({
      where: { id: tenantId },
      data: { stripeCustomerId: customer.id },
    });

    return customer.id;
  }

  /**
   * Create checkout session for subscription
   */
  async createCheckoutSession(params: {
    tenantId: string;
    userId: string;
    priceId: string;
    successUrl: string;
    cancelUrl: string;
    userEmail?: string;
  }): Promise<{ sessionId: string; url: string }> {
    const stripeClient = await this.ensureStripe();
    if (!stripeClient) {
      logger.debug('createCheckoutSession called but billing disabled');
      return {
        sessionId: `mock_cs_${Date.now()}`,
        url: `${params.successUrl}&mock=true`,
      };
    }

    const customerId = await this.getOrCreateCustomer(params.tenantId);

    try {
      const session = await stripeClient.checkout.sessions.create({
        customer: customerId,
        line_items: [
          {
            price: params.priceId,
            quantity: 1,
          },
        ],
        mode: 'subscription',
        success_url: params.successUrl,
        cancel_url: params.cancelUrl,
        allow_promotion_codes: true,
        subscription_data: {
          metadata: {
            tenantId: params.tenantId,
            userId: params.userId,
          },
        },
        metadata: {
            tenantId: params.tenantId,
            userId: params.userId,
        }
      });

      if (!session.url) {
        throw new Error('Failed to create checkout session URL');
      }

      return { sessionId: session.id, url: session.url };
    } catch (error: unknown) {
      const err = error as Error;
      logger.error({ err }, 'Stripe checkout creation failed');
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: `Billing Error: ${err.message}`,
      });
    }
  }

  /**
   * Create customer portal session
   */
  async createPortalSession(params: {
    tenantId: string;
    returnUrl: string;
  }): Promise<{ url: string }> {
    const stripeClient = await this.ensureStripe();
    if (!stripeClient) {
      logger.debug('createPortalSession called but billing disabled');
      return { url: `${params.returnUrl}?mock=true` };
    }

    const customerId = await this.getOrCreateCustomer(params.tenantId);

    try {
      const session = await stripeClient.billingPortal.sessions.create({
        customer: customerId,
        return_url: params.returnUrl,
      });

      return { url: session.url };
    } catch (error: unknown) {
      const err = error as Error;
      logger.error({ err }, 'Stripe portal creation failed');
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: `Portal Error: ${err.message}`,
      });
    }
  }

  /**
   * Sync subscription status from Stripe to DB
   */
  async syncSubscription(stripeSubscriptionId: string): Promise<void> {
    const stripeClient = await this.ensureStripe();
    if (!stripeClient) return;

    const subscription = await stripeClient.subscriptions.retrieve(stripeSubscriptionId);
    const tenantId = subscription.metadata.tenantId;

    if (!tenantId) {
        logger.warn({ stripeSubscriptionId }, 'Subscription missing tenantId metadata');
        return;
    }

    const priceId = subscription.items.data[0]?.price.id;
    const periodEnd = (subscription as unknown as { current_period_end: number }).current_period_end;
    const currentPeriodEnd = new Date(periodEnd * 1000);
    
    // Map Stripe status to our DB status enum
    let status: 'active' | 'past_due' | 'canceled' | 'trial' = 'active';
    
    switch (subscription.status) {
        case 'active': status = 'active'; break;
        case 'past_due':
        case 'unpaid': status = 'past_due'; break;
        case 'canceled': 
        case 'incomplete_expired': status = 'canceled'; break;
        case 'trialing': status = 'trial'; break;
        default: status = 'active';
    }

    await prisma.subscription.upsert({
        where: { tenantId },
        create: {
            tenantId,
            stripeSubscriptionId: subscription.id,
            stripePriceId: priceId,
            stripeCurrentPeriodEnd: currentPeriodEnd,
            status,
        },
        update: {
            stripeSubscriptionId: subscription.id,
            stripePriceId: priceId,
            stripeCurrentPeriodEnd: currentPeriodEnd,
            status,
        }
    });
  }

  /**
   * Handle webhook event
   */
  async handleWebhook(payload: string | Buffer, signature: string): Promise<void> {
    const stripeClient = await this.ensureStripe();
    if (!stripeClient) return;

    // Get webhook secret from settings or env
    const config = await platformSettingsService.getStripeConfig();
    const webhookSecret = config.webhookSecret || process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) {
      logger.error('Webhook secret not configured');
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Webhook not configured' });
    }

    let event: Stripe.Event;

    try {
      event = stripeClient.webhooks.constructEvent(
        payload,
        signature,
        webhookSecret
      );
    } catch (err: unknown) {
      const error = err as Error;
      logger.error(`Webhook signature verification failed: ${error.message}`);
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid signature' });
    }

    logger.info({ type: event.type }, 'Stripe Webhook Received');

    switch (event.type) {
        case 'checkout.session.completed': {
            const session = event.data.object as Stripe.Checkout.Session;
            if (session.subscription) {
                await this.syncSubscription(session.subscription as string);
            }
            break;
        }
        case 'customer.subscription.updated':
        case 'customer.subscription.deleted':
        case 'customer.subscription.created': {
            const subscription = event.data.object as Stripe.Subscription;
            await this.syncSubscription(subscription.id);
            break;
        }
    }
  }

    /**
   * Get subscription status
   */
  async getSubscription(tenantId: string): Promise<any> {
    const sub = await prisma.subscription.findUnique({
      where: { tenantId },
      include: { plan: true }
    });

    if (!sub) {
        return {
            status: 'none',
            planId: null,
            currentPeriodEnd: null
        };
    }

    return {
        status: sub.status,
        planId: sub.planId || sub.planKey, // compatibility
        currentPeriodEnd: sub.stripeCurrentPeriodEnd || sub.renewalDate,
        stripePriceId: sub.stripePriceId,
        plan: sub.plan
    };
  }

  /**
   * Create a plan in Stripe (Admin)
   */
  async createStripeProduct(name: string, priceMonthly: number, priceYearly: number): Promise<{
    productId: string;
    monthlyPriceId: string;
    yearlyPriceId: string;
  }> {
    const stripeClient = await this.ensureStripe();
    if (!stripeClient) {
        return {
            productId: `prod_mock_${Date.now()}`,
            monthlyPriceId: `price_mock_mo_${Date.now()}`,
            yearlyPriceId: `price_mock_yr_${Date.now()}`,
        };
    }

    const product = await stripeClient.products.create({ name });

    const monthlyPrice = await stripeClient.prices.create({
        product: product.id,
        unit_amount: Math.round(priceMonthly * 100),
        currency: 'usd',
        recurring: { interval: 'month' },
    });

    const yearlyPrice = await stripeClient.prices.create({
        product: product.id,
        unit_amount: Math.round(priceYearly * 100),
        currency: 'usd',
        recurring: { interval: 'year' },
    });

    return {
        productId: product.id,
        monthlyPriceId: monthlyPrice.id,
        yearlyPriceId: yearlyPrice.id,
    };
  }

  /**
   * Test Stripe connection with current credentials
   */
  async testConnection(): Promise<{ success: boolean; message: string; mode?: 'test' | 'live' }> {
    try {
      const stripeClient = await this.ensureStripe();
      
      if (!stripeClient) {
        return { success: false, message: 'Stripe not configured' };
      }

      // Try to list customers (limited to 1) to verify credentials
      await stripeClient.customers.list({ limit: 1 });
      
      const config = await platformSettingsService.getStripeConfig();
      
      return {
        success: true,
        message: 'Connection successful',
        mode: config.mode,
      };
    } catch (error: unknown) {
      const err = error as Error;
      logger.error({ err }, 'Stripe connection test failed');
      return {
        success: false,
        message: err.message || 'Connection failed',
      };
    }
  }

  /**
   * Clear Stripe client cache (force re-initialization on next call)
   */
  clearCache(): void {
    currentSecretKey = null;
    stripe = null;
    platformSettingsService.clearCache();
    logger.info('Billing service cache cleared');
  }
}

// Singleton instance
export const billingService = new BillingService();
export default billingService;
