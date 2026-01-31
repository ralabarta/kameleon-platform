'use client';

/**
 * Financial Entry Form Component
 *
 * Add budget, plan, committed, or actual financial entries.
 */

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslations } from 'next-intl';
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { trpc } from '@/lib/trpc';
import { Loader2, DollarSign } from 'lucide-react';

const financialEntrySchema = z.object({
  direction: z.enum(['expense', 'revenue']),
  bucket: z.enum(['budget', 'plan', 'committed', 'actual']),
  amount: z.number().positive('Amount must be positive'),
  currency: z.string().length(3),
  date: z.string().min(1, 'Date is required'),
  description: z.string().max(1000).optional(),
  vendorName: z.string().max(255).optional(),
  externalRef: z.string().max(100).optional(),
  categoryId: z.string().uuid().optional().nullable(),
});

type FinancialEntryFormData = z.infer<typeof financialEntrySchema>;

interface FinancialEntryFormProps {
  projectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function FinancialEntryForm({
  projectId,
  open,
  onOpenChange,
  onSuccess,
}: FinancialEntryFormProps) {
  const t = useTranslations('projects');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: categories } = trpc.financials.listCategories.useQuery({}, { enabled: open });
  const createMutation = trpc.financials.createEntry.useMutation();
  const utils = trpc.useUtils();

  const form = useForm<FinancialEntryFormData>({
    resolver: zodResolver(financialEntrySchema),
    defaultValues: {
      direction: 'expense',
      bucket: 'actual',
      amount: 0,
      currency: 'USD',
      date: format(new Date(), 'yyyy-MM-dd'),
      description: '',
      vendorName: '',
      externalRef: '',
      categoryId: null,
    },
  });

  const onSubmit = async (data: FinancialEntryFormData) => {
    setIsSubmitting(true);
    try {
      await createMutation.mutateAsync({
        projectId,
        direction: data.direction,
        bucket: data.bucket,
        amount: data.amount,
        currency: data.currency,
        date: new Date(data.date),
        description: data.description,
        vendorName: data.vendorName,
        externalRef: data.externalRef,
        categoryId: data.categoryId || undefined,
      });
      await utils.financials.listEntries.invalidate();
      await utils.financials.projectSummary.invalidate();
      onOpenChange(false);
      onSuccess?.();
      form.reset();
    } catch (error) {
      console.error('Failed to create financial entry:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            {t('financial.addEntry')}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {/* Direction */}
              <FormField
                control={form.control}
                name="direction"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('financial.direction')}</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="expense">{t('financial.expense')}</SelectItem>
                        <SelectItem value="revenue">{t('financial.revenue')}</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Bucket */}
              <FormField
                control={form.control}
                name="bucket"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('financial.bucket')}</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="budget">{t('financials.budget')}</SelectItem>
                        <SelectItem value="plan">{t('financials.planned')}</SelectItem>
                        <SelectItem value="committed">{t('financial.committed')}</SelectItem>
                        <SelectItem value="actual">{t('financials.actual')}</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Amount */}
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('financial.amount')}</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        {...field}
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Date */}
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('financial.date')}</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Category - Optional field */}
            <FormField
              control={form.control}
              name="categoryId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('financial.category')}</FormLabel>
                  <Select
                    value={field.value || ''}
                    onValueChange={(v) => field.onChange(v || null)}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t('financial.selectCategory')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {!categories || categories.length === 0 ? (
                        <div className="py-2 px-2 text-sm text-muted-foreground text-center">
                          {t('financial.noCategories')}
                        </div>
                      ) : (
                        categories.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id}>
                            {cat.name}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Vendor */}
            <FormField
              control={form.control}
              name="vendorName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('financial.vendor')}</FormLabel>
                  <FormControl>
                    <Input placeholder={t('financial.vendorPlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Description */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('financial.description')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('financial.descriptionPlaceholder')}
                      rows={2}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                {t('form.cancel')}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t('form.create')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
