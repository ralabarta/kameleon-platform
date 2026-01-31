/**
 * Plans Management Page
 *
 * SuperAdmin page for managing subscription plans via Stripe Integration.
 */

'use client';

import { useState } from 'react';
import { Plus, CreditCard } from 'lucide-react';
import { PlansList, SubscriptionPlan } from '@/components/superadmin/plans/plans-list';
import { PlanDialog } from '@/components/superadmin/plans/plan-dialog';
import { useTranslations } from 'next-intl';
import { trpc } from '@/lib/trpc';

export default function PlansPage() {
  const t = useTranslations('superadmin');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);

  const utils = trpc.useUtils();

  // Pre-fetch query to ensure data is fresh
  const { data: plans, isLoading } = trpc.adminBilling.getPlans.useQuery();

  const handleEdit = (plan: SubscriptionPlan) => {
    setSelectedPlan(plan);
    setIsDialogOpen(true);
  };

  const handleClose = () => {
    setIsDialogOpen(false);
    setSelectedPlan(null);
  };

  const handleSuccess = () => {
    utils.adminBilling.getPlans.invalidate();
    handleClose();
  };

  return (
    <div className="page-padding">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
            <CreditCard className="h-6 w-6 sm:h-7 sm:w-7" />
            {t('plans.title')}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            {t('plans.description')}
          </p>
        </div>
        <button
          onClick={() => setIsDialogOpen(true)}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          {t('plans.create')}
        </button>
      </div>

      <PlansList plans={plans || []} isLoading={isLoading} onEdit={handleEdit} />

      <PlanDialog
        plan={selectedPlan}
        isOpen={isDialogOpen}
        onClose={handleClose}
        onSuccess={handleSuccess}
      />
    </div>
  );
}
