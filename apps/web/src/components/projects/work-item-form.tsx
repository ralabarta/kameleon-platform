'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslations } from 'next-intl';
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
import { useAuth } from '@/lib/auth/useAuth';
import { Loader2, FolderOpen, User, Calendar } from 'lucide-react';
import { toast } from 'sonner';

const workItemSchema = z.object({
  title: z.string().min(1, 'Title is required').max(500),
  description: z.string().max(10000).optional(),
  typeId: z.string().uuid('Type is required'),
  stateId: z.string().uuid().optional().nullable(),
  priority: z.number().int().min(0).max(5),
  assigneeId: z.string().uuid().optional().nullable(),
  containerId: z.string().uuid().optional().nullable(),
  estimateMinutes: z.number().int().min(0).optional().nullable(),
  dueDate: z.string().optional().nullable(),
});

type WorkItemFormData = z.infer<typeof workItemSchema>;

interface WorkItemFormProps {
  projectId: string;
  defaultStateId?: string | null;
  workItem?: {
    id: string;
    title: string;
    description?: string | null;
    typeId: string;
    stateId?: string | null;
    priority: number;
    assigneeId?: string | null;
    containerId?: string | null;
    estimateMinutes?: number | null;
    dueDate?: string | Date | null;
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function WorkItemForm({
  projectId,
  defaultStateId,
  workItem,
  open,
  onOpenChange,
  onSuccess,
}: WorkItemFormProps) {
  const t = useTranslations('projects');
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEditing = !!workItem;

  const { data: workItemTypes } = trpc.workflows.listWorkItemTypes.useQuery(undefined, {
    enabled: open,
  });

  const GLOBAL_DEFAULT_WORKFLOW_ID = '00000000-0000-0000-0000-000000000001';
  const { data: workflow } = trpc.workflows.getById.useQuery(
    { id: GLOBAL_DEFAULT_WORKFLOW_ID },
    { enabled: open && isEditing }
  );

  const { data: containers } = trpc.projects.listContainers.useQuery(
    { projectId },
    { enabled: open }
  );

  const { data: members } = trpc.projects.listMembers.useQuery({ projectId }, { enabled: open });

  const createMutation = trpc.workItems.create.useMutation();
  const updateMutation = trpc.workItems.update.useMutation();
  const utils = trpc.useUtils();

  const form = useForm<WorkItemFormData>({
    resolver: zodResolver(workItemSchema),
    defaultValues: {
      title: '',
      description: '',
      typeId: '',
      stateId: null,
      priority: 2,
      assigneeId: null,
      containerId: null,
      estimateMinutes: null,
      dueDate: null,
    },
  });

  useEffect(() => {
    if (open) {
      if (workItem) {
        const dueDateValue = workItem.dueDate
          ? typeof workItem.dueDate === 'string'
            ? workItem.dueDate.split('T')[0]
            : workItem.dueDate.toISOString().split('T')[0]
          : null;
        form.reset({
          title: workItem.title || '',
          description: workItem.description || '',
          typeId: workItem.typeId || '',
          stateId: workItem.stateId || null,
          priority: workItem.priority ?? 2,
          assigneeId: workItem.assigneeId || null,
          containerId: workItem.containerId || null,
          estimateMinutes: workItem.estimateMinutes || null,
          dueDate: dueDateValue,
        });
      } else {
        form.reset({
          title: '',
          description: '',
          typeId: '',
          stateId: null,
          priority: 2,
          assigneeId: null,
          containerId: null,
          estimateMinutes: null,
          dueDate: null,
        });
      }
    }
  }, [workItem, form, open]);

  const onSubmit = async (data: WorkItemFormData) => {
    setIsSubmitting(true);
    try {
      if (isEditing) {
        await updateMutation.mutateAsync({
          workItemId: workItem.id,
          title: data.title,
          description: data.description ?? undefined,
          typeId: data.typeId,
          stateId: data.stateId ?? undefined,
          priority: data.priority,
          containerId: data.containerId ?? undefined,
          assigneeId: data.assigneeId ?? undefined,
          estimateMinutes: data.estimateMinutes ?? undefined,
          dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
        });
        toast.success(t('workItem.updateSuccess'));
      } else {
        await createMutation.mutateAsync({
          projectId,
          typeId: data.typeId,
          stateId: defaultStateId ?? undefined,
          title: data.title,
          description: data.description ?? undefined,
          priority: data.priority,
          containerId: data.containerId ?? undefined,
          assigneeId: data.assigneeId ?? undefined,
          estimateMinutes: data.estimateMinutes ?? undefined,
          dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
          reporterId: user?.id,
        });
        toast.success(t('workItem.createSuccess'));
      }
      await utils.workItems.list.invalidate();
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      toast.error(isEditing ? t('workItem.updateError') : t('workItem.createError'), {
        description: message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const priorityOptions = [
    { value: 0, label: t('priority.lowest') },
    { value: 1, label: t('priority.low') },
    { value: 2, label: t('priority.medium') },
    { value: 3, label: t('priority.high') },
    { value: 4, label: t('priority.critical') },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? t('workItem.edit') : t('workItem.create')}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="typeId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('workItem.type')}</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t('workItem.selectType')} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {workItemTypes?.map((type) => (
                          <SelectItem key={type.id} value={type.id}>
                            <span className="flex items-center gap-2">
                              <span
                                className="w-3 h-3 rounded-sm"
                                style={{ backgroundColor: type.color || '#6b7280' }}
                              />
                              {type.name}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {isEditing && workflow?.states && (
                <FormField
                  control={form.control}
                  name="stateId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('list.state')}</FormLabel>
                      <Select
                        value={field.value || '__none__'}
                        onValueChange={(v) => field.onChange(v === '__none__' ? null : v)}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={t('list.state')} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {workflow.states.map((state) => (
                            <SelectItem key={state.id} value={state.id}>
                              <span className="flex items-center gap-2">
                                <span
                                  className="w-3 h-3 rounded-full"
                                  style={{ backgroundColor: state.color || '#6b7280' }}
                                />
                                {state.name}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <FormField
                control={form.control}
                name="containerId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-1">
                      <FolderOpen className="h-3.5 w-3.5" />
                      {t('workItem.container')}
                    </FormLabel>
                    <Select
                      value={field.value || '__none__'}
                      onValueChange={(v) => field.onChange(v === '__none__' ? null : v)}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t('workItem.selectContainer')} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="__none__">
                          <span className="text-muted-foreground">{t('workItem.noContainer')}</span>
                        </SelectItem>
                        {containers?.map((container) => (
                          <SelectItem key={container.id} value={container.id}>
                            <span className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground capitalize">
                                [{container.containerType}]
                              </span>
                              {container.name}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('workItem.title')}</FormLabel>
                  <FormControl>
                    <Input placeholder={t('workItem.titlePlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('workItem.description')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('workItem.descriptionPlaceholder')}
                      rows={4}
                      {...field}
                      value={field.value || ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('workItem.priority')}</FormLabel>
                    <Select
                      value={String(field.value)}
                      onValueChange={(v) => field.onChange(Number(v))}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {priorityOptions.map((opt) => (
                          <SelectItem key={opt.value} value={String(opt.value)}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="assigneeId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-1">
                      <User className="h-3.5 w-3.5" />
                      {t('workItem.assignee')}
                    </FormLabel>
                    <Select
                      value={field.value || '__none__'}
                      onValueChange={(v) => field.onChange(v === '__none__' ? null : v)}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t('workItem.unassigned')} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="__none__">
                          <span className="text-muted-foreground">{t('workItem.unassigned')}</span>
                        </SelectItem>
                        {members?.map((member) => (
                          <SelectItem key={member.userId} value={member.userId}>
                            <span className="flex items-center gap-2">
                              <div className="w-5 h-5 rounded-full bg-muted flex items-center justify-center text-xs">
                                {member.user?.name?.[0] || '?'}
                              </div>
                              {member.user?.name || member.user?.email}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="estimateMinutes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('workItem.estimate')}</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="0"
                        {...field}
                        value={field.value || ''}
                        onChange={(e) =>
                          field.onChange(e.target.value ? Number(e.target.value) : null)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="dueDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {t('workItem.dueDate')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="date"
                      {...field}
                      value={field.value || ''}
                      onChange={(e) => field.onChange(e.target.value || null)}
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
                {isEditing ? t('form.save') : t('form.create')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
