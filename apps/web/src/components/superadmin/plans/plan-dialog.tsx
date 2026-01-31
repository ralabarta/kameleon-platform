'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { SubscriptionPlan } from './plans-list';

const planSchema = z.object({
  key: z
    .string()
    .min(3, 'Key must be at least 3 characters')
    .regex(/^[a-z0-9-]+$/, 'Key must be lowercase alphanumeric with hyphens'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  description: z.string().optional(),
  priceMonthly: z.number().min(0),
  priceYearly: z.number().min(0),
  maxUsers: z.number().int().min(1),
  maxProjects: z.number().int().min(1),
  isActive: z.boolean(),
  sortOrder: z.number().int(),
});

type PlanFormData = z.infer<typeof planSchema>;

interface PlanDialogProps {
  plan: SubscriptionPlan | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function PlanDialog({ plan, isOpen, onClose, onSuccess }: PlanDialogProps) {
  const isEditing = !!plan;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PlanFormData>({
    resolver: zodResolver(planSchema),
    defaultValues: {
      key: '',
      name: '',
      description: '',
      priceMonthly: 0,
      priceYearly: 0,
      maxUsers: 5,
      maxProjects: 10,
      isActive: true,
      sortOrder: 0,
    },
  });

  // Reset form when opening
  useEffect(() => {
    if (isOpen) {
      if (plan) {
        reset({
          key: plan.id,
          name: plan.name,
          description: plan.description || '',
          priceMonthly: plan.priceMonthly,
          priceYearly: plan.priceYearly,
          // Extract existing limits if possible, or use defaults for now since we mapped from a simplified object
          maxUsers: 5,
          maxProjects: 10,
          isActive: true, // We don't expose isActive in list yet, assuming true
          sortOrder: 0,
        });
      } else {
        reset({
          key: '',
          name: '',
          description: '',
          priceMonthly: 0,
          priceYearly: 0,
          maxUsers: 5,
          maxProjects: 10,
          isActive: true,
          sortOrder: 0,
        });
      }
    }
  }, [isOpen, plan, reset]);

  const createMutation = trpc.adminBilling.createPlan.useMutation({
    onSuccess: () => {
      toast.success('Plan created successfully');
      onSuccess();
    },
    onError: (err) => {
      toast.error(`Failed to create plan: ${err.message}`);
    },
  });

  const updateMutation = trpc.adminBilling.updatePlan.useMutation({
    onSuccess: () => {
      toast.success('Plan updated successfully');
      onSuccess();
    },
    onError: (err) => {
      toast.error(`Failed to update plan: ${err.message}`);
    },
  });

  const onSubmit = (data: PlanFormData) => {
    if (isEditing && plan) {
      updateMutation.mutate({
        id: plan.id, // Using the plan ID
        name: data.name,
        description: data.description,
        isActive: data.isActive,
        sortOrder: data.sortOrder,
        // Price/Key updates not supported in MVP update
      });
    } else {
      createMutation.mutate(data);
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Plan' : 'Create New Plan'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Plan Key (ID)</label>
              <input
                {...register('key')}
                disabled={isEditing}
                className="w-full px-3 py-2 border rounded-md disabled:opacity-50"
                placeholder="e.g. professional"
              />
              {errors.key && <p className="text-sm text-red-500">{errors.key.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Plan Name</label>
              <input
                {...register('name')}
                className="w-full px-3 py-2 border rounded-md"
                placeholder="e.g. Professional"
              />
              {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>
            <textarea
              {...register('description')}
              rows={3}
              className="w-full px-3 py-2 border rounded-md"
              placeholder="Internal description or customer facing summary..."
            />
          </div>

          <div className="p-4 bg-muted/50 rounded-lg space-y-4">
            <h4 className="text-sm font-semibold flex items-center gap-2">
              Pricing (USD)
              {isEditing && (
                <span className="text-xs font-normal text-muted-foreground">
                  (Cannot be changed after creation)
                </span>
              )}
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Monthly Price</label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-muted-foreground">$</span>
                  <input
                    type="number"
                    step="0.01"
                    {...register('priceMonthly', { valueAsNumber: true })}
                    disabled={isEditing}
                    className="w-full pl-7 pr-3 py-2 border rounded-md disabled:opacity-50"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Yearly Price</label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-muted-foreground">$</span>
                  <input
                    type="number"
                    step="0.01"
                    {...register('priceYearly', { valueAsNumber: true })}
                    disabled={isEditing}
                    className="w-full pl-7 pr-3 py-2 border rounded-md disabled:opacity-50"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Max Users</label>
              <input
                type="number"
                {...register('maxUsers', { valueAsNumber: true })}
                disabled={isEditing}
                className="w-full px-3 py-2 border rounded-md disabled:opacity-50"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Max Projects</label>
              <input
                type="number"
                {...register('maxProjects', { valueAsNumber: true })}
                disabled={isEditing}
                className="w-full px-3 py-2 border rounded-md disabled:opacity-50"
              />
            </div>
          </div>

          {isEditing && (
            <div className="flex items-center gap-2">
              <input type="checkbox" {...register('isActive')} id="isActive" className="h-4 w-4" />
              <label htmlFor="isActive" className="text-sm font-medium">
                Active (Visible for purchase)
              </label>
            </div>
          )}

          <DialogFooter>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium hover:bg-accent rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save Changes' : 'Create Plan'}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
