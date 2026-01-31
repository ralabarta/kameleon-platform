'use client';

import { useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { trpc } from '@/lib/trpc';
import { Check, CreditCard, ExternalLink, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import clsx from 'clsx';
// import { useTranslations } from 'next-intl'; // Removed - unused

export default function BillingPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [billingInterval, setBillingInterval] = useState<'monthly' | 'yearly'>('monthly');
  // const _t = useTranslations('settings'); // Removed - unused for now

  // Check for success/cancel params from Stripe redirect
  if (searchParams.get('success')) {
    toast.success('Subscription updated successfully!');
    router.replace('/settings/billing'); // Clear params
  }
  if (searchParams.get('canceled')) {
    toast.error('Subscription update canceled.');
    router.replace('/settings/billing');
  }

  // Define explicit plan type to avoid deep instantiation
  type Plan = {
    id: string;
    key: string;
    name: string;
    description?: string | null;
    priceMonthly: number;
    priceYearly: number;
    isActive: boolean;
  };
  const { data: plans, isLoading: isLoadingPlans } = trpc.billing.getPlans.useQuery() as {
    data: Plan[] | undefined;
    isLoading: boolean;
  };
  const { data: subscription, isLoading: isLoadingSub } = trpc.billing.getSubscription.useQuery();

  const checkoutMutation = trpc.billing.createCheckout.useMutation({
    onError: (err) => toast.error(err.message),
  });

  const portalMutation = trpc.billing.createPortalSession.useMutation({
    onSuccess: (data) => {
      window.location.href = data.url;
    },
    onError: (err) => toast.error(err.message),
  });

  const handleUpgrade = async (planKey: string) => {
    try {
      const result = await checkoutMutation.mutateAsync({
        planKey,
        interval: billingInterval,
      });
      window.location.href = result.url;
    } catch (error) {
      // Toast handled in mutation onError
    }
  };

  const handleManageSubscription = () => {
    portalMutation.mutate();
  };

  if (isLoadingPlans || isLoadingSub) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const currentPlanId = subscription?.planId;

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <CreditCard className="h-6 w-6" />
          Billing & Subscription
        </h1>
        <p className="text-muted-foreground mt-2">
          Manage your subscription plan and billing information.
        </p>
      </div>

      {/* Current Subscription Status */}
      <div className="bg-card border rounded-lg p-6 mb-10 shadow-sm">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-lg font-semibold mb-1">Current Plan</h2>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-purple-600 capitalize">
                {subscription?.plan?.name || 'Free Plan'}
              </span>
              <span
                className={clsx(
                  'px-2 py-0.5 rounded-full text-xs font-medium capitalize',
                  subscription?.status === 'active'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-gray-100 text-gray-700'
                )}
              >
                {subscription?.status || 'Active'}
              </span>
            </div>
            {subscription?.currentPeriodEnd && (
              <p className="text-sm text-muted-foreground mt-1">
                Renews on {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
              </p>
            )}
          </div>

          <button
            onClick={handleManageSubscription}
            disabled={portalMutation.isPending}
            className="flex items-center gap-2 px-4 py-2 border rounded-md hover:bg-accent transition-colors disabled:opacity-50"
          >
            {portalMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ExternalLink className="h-4 w-4" />
            )}
            Manage Billing via Stripe
          </button>
        </div>
      </div>

      {/* Plans Selection */}
      <div className="space-y-6">
        <div className="flex justify-center">
          <div className="flex items-center bg-muted p-1 rounded-lg">
            <button
              onClick={() => setBillingInterval('monthly')}
              className={clsx(
                'px-4 py-2 rounded-md text-sm font-medium transition-all',
                billingInterval === 'monthly'
                  ? 'bg-background shadow-sm text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingInterval('yearly')}
              className={clsx(
                'px-4 py-2 rounded-md text-sm font-medium transition-all relative',
                billingInterval === 'yearly'
                  ? 'bg-background shadow-sm text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              Yearly{' '}
              <span className="absolute -top-2 -right-2 bg-green-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                SAVE 20%
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {plans?.map((plan) => {
            const isCurrent = currentPlanId === plan.id; // Correct check using Key
            const price = billingInterval === 'monthly' ? plan.priceMonthly : plan.priceYearly;

            return (
              <div
                key={plan.id}
                className={clsx(
                  'relative rounded-xl border p-6 flex flex-col transition-all duration-200',
                  isCurrent
                    ? 'border-primary ring-1 ring-primary shadow-md bg-primary/5'
                    : 'hover:border-primary/50 hover:shadow-lg bg-card'
                )}
              >
                {isCurrent && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground px-3 py-1 rounded-full text-xs font-medium">
                    Current Plan
                  </div>
                )}

                <h3 className="text-xl font-bold">{plan.name}</h3>
                <p className="text-muted-foreground text-sm mt-2 flex-grow">{plan.description}</p>

                <div className="mt-4 mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-bold">${price}</span>
                    <span className="text-muted-foreground text-sm">
                      /{billingInterval === 'monthly' ? 'mo' : 'yr'}
                    </span>
                  </div>
                </div>

                <ul className="space-y-3 mb-8 flex-grow">
                  {/* Feature mapping - simplified for MVP */}
                  <li className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-green-500 flex-shrink-0" />
                    <span>Unlimited Access</span>
                  </li>
                </ul>

                <button
                  onClick={() => handleUpgrade(plan.id)}
                  disabled={isCurrent || checkoutMutation.isPending}
                  className={clsx(
                    'w-full py-2 px-4 rounded-md font-medium transition-colors flex items-center justify-center gap-2',
                    isCurrent
                      ? 'bg-muted text-muted-foreground cursor-default'
                      : 'bg-primary text-primary-foreground hover:bg-primary/90'
                  )}
                >
                  {checkoutMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isCurrent ? 'Current Plan' : 'Upgrade Plan'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
