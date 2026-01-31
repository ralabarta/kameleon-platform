'use client';

/**
 * Time Entry Form Component
 *
 * Dialog form for creating and editing time entries.
 */

import { useState, useEffect } from 'react';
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
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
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
import { Loader2, Clock, Pencil } from 'lucide-react';
import { toast } from 'sonner';

const timeEntrySchema = z
  .object({
    date: z.string().min(1, 'Date is required'),
    hours: z.number().min(0),
    minutes: z.number().min(0).max(59),
    description: z.string().max(1000).optional(),
    isBillable: z.boolean(),
    userId: z.string().uuid().optional(),
  })
  .refine((data) => data.hours > 0 || data.minutes > 0, {
    message: 'Duration must be at least 1 minute',
    path: ['hours'],
  });

type TimeEntryFormData = z.infer<typeof timeEntrySchema>;

// Type for time entry being edited
export interface TimeEntryData {
  id: string;
  date: Date | string;
  durationMinutes: number;
  description?: string | null;
  isBillable: boolean;
  userId: string;
  status: string;
}

interface TimeEntryFormProps {
  projectId: string;
  workItemId?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  isAdmin?: boolean;
  /** Pass existing time entry to enable edit mode */
  editEntry?: TimeEntryData | null;
}

export function TimeEntryForm({
  projectId,
  workItemId,
  open,
  onOpenChange,
  onSuccess,
  isAdmin = false,
  editEntry,
}: TimeEntryFormProps) {
  const t = useTranslations('projects');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEditMode = !!editEntry;

  const createMutation = trpc.timeEntries.create.useMutation({
    onError: (error) => {
      toast.error(t('timeEntry.error'), { description: error.message });
    },
    onSuccess: () => {
      toast.success(t('timeEntry.success'));
    },
  });

  const updateMutation = trpc.timeEntries.update.useMutation({
    onError: (error) => {
      toast.error(t('timeEntry.updateError'), { description: error.message });
    },
    onSuccess: () => {
      toast.success(t('timeEntry.updateSuccess'));
    },
  });

  const utils = trpc.useUtils();

  // Fetch members for admin user selector
  const { data: members, isLoading: membersLoading } = trpc.projects.listMembers.useQuery(
    { projectId },
    { enabled: open && isAdmin }
  );

  const form = useForm<TimeEntryFormData>({
    resolver: zodResolver(timeEntrySchema),
    defaultValues: {
      date: format(new Date(), 'yyyy-MM-dd'),
      hours: 0,
      minutes: 0,
      description: '',
      isBillable: true,
      userId: undefined,
    },
  });

  // Reset form when dialog opens or edit entry changes
  useEffect(() => {
    if (open) {
      if (editEntry) {
        // Edit mode - populate with existing data
        const hours = Math.floor(editEntry.durationMinutes / 60);
        const minutes = editEntry.durationMinutes % 60;
        const dateStr =
          typeof editEntry.date === 'string'
            ? editEntry.date.split('T')[0]
            : format(new Date(editEntry.date), 'yyyy-MM-dd');

        form.reset({
          date: dateStr,
          hours,
          minutes,
          description: editEntry.description || '',
          isBillable: editEntry.isBillable,
          userId: editEntry.userId,
        });
      } else {
        // Create mode - reset to defaults
        form.reset({
          date: format(new Date(), 'yyyy-MM-dd'),
          hours: 0,
          minutes: 0,
          description: '',
          isBillable: true,
          userId: undefined,
        });
      }
    }
  }, [open, editEntry, form]);

  const handleSubmit = async (data: TimeEntryFormData) => {
    const durationMinutes = data.hours * 60 + data.minutes;

    if (durationMinutes < 1) {
      form.setError('hours', { message: 'Duration must be at least 1 minute' });
      toast.error(t('timeEntry.error'), { description: 'Duration must be at least 1 minute' });
      return;
    }

    setIsSubmitting(true);
    try {
      if (isEditMode && editEntry) {
        // Update existing entry
        await updateMutation.mutateAsync({
          timeEntryId: editEntry.id,
          date: new Date(data.date),
          durationMinutes,
          description: data.description,
          isBillable: data.isBillable,
        });
      } else {
        // Create new entry
        await createMutation.mutateAsync({
          projectId,
          workItemId,
          date: new Date(data.date),
          durationMinutes,
          description: data.description,
          isBillable: data.isBillable,
          userId: data.userId,
        });
      }

      await utils.timeEntries.list.invalidate();
      await utils.timeEntries.myEntries.invalidate();
      await utils.timeEntries.projectSummary.invalidate();
      onOpenChange(false);
      onSuccess?.();
    } catch {
      // Error is already handled by onError in useMutation
    } finally {
      setIsSubmitting(false);
    }
  };

  // Explicit submit handler for button click (backup for form submit)
  const handleButtonClick = () => {
    form.handleSubmit(handleSubmit)();
  };

  // Check if entry can be edited (only draft/rejected can be edited)
  const canEditEntry =
    !editEntry || editEntry.status === 'draft' || editEntry.status === 'rejected';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isEditMode ? (
              <>
                <Pencil className="h-5 w-5" />
                {t('timeEntry.edit')}
              </>
            ) : (
              <>
                <Clock className="h-5 w-5" />
                {t('timeEntry.log')}
              </>
            )}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            {/* User selector for admins (only on create) */}
            {isAdmin && !isEditMode && (
              <FormField
                control={form.control}
                name="userId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('timeEntry.user')}</FormLabel>
                    <Select
                      value={field.value || ''}
                      onValueChange={field.onChange}
                      disabled={membersLoading}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue
                            placeholder={membersLoading ? 'Loading...' : t('timeEntry.selectUser')}
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {members && members.length > 0 ? (
                          members.map((member) => (
                            <SelectItem key={member.userId} value={member.userId}>
                              {member.user.name || member.user.email}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="no-members" disabled>
                            No members available
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('timeEntry.date')}</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} disabled={!canEditEntry} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-2">
              <Label>{t('timeEntry.duration')}</Label>
              <div className="flex gap-2">
                <FormField
                  control={form.control}
                  name="hours"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          placeholder="0"
                          disabled={!canEditEntry}
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <span className="text-xs text-gray-500">{t('timeEntry.hours')}</span>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="minutes"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          max="59"
                          placeholder="0"
                          disabled={!canEditEntry}
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <span className="text-xs text-gray-500">{t('timeEntry.minutes')}</span>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('timeEntry.description')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('timeEntry.descriptionPlaceholder')}
                      rows={3}
                      disabled={!canEditEntry}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isBillable"
              render={({ field }) => (
                <FormItem className="flex items-center gap-2">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={!canEditEntry}
                    />
                  </FormControl>
                  <FormLabel className="!mt-0">{t('timeEntry.billable')}</FormLabel>
                </FormItem>
              )}
            />

            {!canEditEntry && (
              <p className="text-sm text-amber-600 dark:text-amber-400">
                {t('timeEntry.cannotEditStatus')}
              </p>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                {t('form.cancel')}
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || !canEditEntry}
                onClick={handleButtonClick}
              >
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEditMode ? t('form.save') : t('timeEntry.log')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
