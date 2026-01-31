'use client';

/**
 * Container Form Component
 * 
 * Create/Edit form for project containers (phases, sprints, epics, etc.)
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
import { Loader2, FolderKanban } from 'lucide-react';

const containerSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  containerType: z.enum(['phase', 'stage', 'epic', 'sprint', 'board_column', 'milestone', 'custom']),
  description: z.string().max(1000).optional(),
  startPlan: z.string().optional().nullable(),
  endPlan: z.string().optional().nullable(),
  parentId: z.string().uuid().optional().nullable(),
});

type ContainerFormData = z.infer<typeof containerSchema>;

const CONTAINER_TYPES = [
  { value: 'phase', label: 'Phase' },
  { value: 'stage', label: 'Stage' },
  { value: 'epic', label: 'Epic' },
  { value: 'sprint', label: 'Sprint' },
  { value: 'board_column', label: 'Board Column' },
  { value: 'milestone', label: 'Milestone' },
  { value: 'custom', label: 'Custom' },
];

interface ContainerFormProps {
  projectId: string;
  container?: {
    id: string;
    name: string;
    containerType: string;
    description?: string | null;
    startPlan?: Date | null;
    endPlan?: Date | null;
    parentId?: string | null;
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function ContainerForm({ 
  projectId, 
  container, 
  open, 
  onOpenChange,
  onSuccess 
}: ContainerFormProps) {
  const t = useTranslations('projects');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEditing = !!container;

  const { data: existingContainers } = trpc.projects.listContainers.useQuery(
    { projectId },
    { enabled: open }
  );

  const createMutation = trpc.projects.createContainer.useMutation();
  const updateMutation = trpc.projects.updateContainer.useMutation();
  const utils = trpc.useUtils();

  const form = useForm<ContainerFormData>({
    resolver: zodResolver(containerSchema),
    defaultValues: {
      name: container?.name || '',
      containerType: (container?.containerType as ContainerFormData['containerType']) || 'phase',
      description: container?.description || '',
      startPlan: container?.startPlan ? format(new Date(container.startPlan), 'yyyy-MM-dd') : null,
      endPlan: container?.endPlan ? format(new Date(container.endPlan), 'yyyy-MM-dd') : null,
      parentId: container?.parentId || null,
    },
  });

  const onSubmit = async (data: ContainerFormData) => {
    setIsSubmitting(true);
    try {
      if (isEditing) {
        await updateMutation.mutateAsync({
          containerId: container.id,
          name: data.name,
          description: data.description,
          startPlan: data.startPlan ? new Date(data.startPlan) : null,
          endPlan: data.endPlan ? new Date(data.endPlan) : null,
        });
      } else {
        await createMutation.mutateAsync({
          projectId,
          name: data.name,
          containerType: data.containerType,
          description: data.description,
          parentId: data.parentId || undefined,
          startPlan: data.startPlan ? new Date(data.startPlan) : undefined,
          endPlan: data.endPlan ? new Date(data.endPlan) : undefined,
        });
      }
      await utils.projects.listContainers.invalidate({ projectId });
      onOpenChange(false);
      onSuccess?.();
      form.reset();
    } catch (error) {
      console.error('Failed to save container:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FolderKanban className="h-5 w-5" />
            {isEditing ? t('container.edit') : t('container.create')}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* Type */}
            <FormField
              control={form.control}
              name="containerType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('container.type')}</FormLabel>
                  <Select 
                    value={field.value} 
                    onValueChange={field.onChange}
                    disabled={isEditing}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {CONTAINER_TYPES.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Name */}
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('container.name')}</FormLabel>
                  <FormControl>
                    <Input placeholder={t('container.namePlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Parent Container */}
            <FormField
              control={form.control}
              name="parentId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('container.parent')}</FormLabel>
                  <Select 
                    value={field.value || 'none'} 
                    onValueChange={(v) => field.onChange(v === 'none' ? null : v)}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t('container.noParent')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">{t('container.noParent')}</SelectItem>
                      {existingContainers
                        ?.filter((c: { id: string; name: string }) => c.id !== container?.id)
                        .map((c: { id: string; name: string }) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Date Range */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startPlan"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('container.startDate')}</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} value={field.value || ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="endPlan"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('container.endDate')}</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} value={field.value || ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Description */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('container.description')}</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder={t('container.descriptionPlaceholder')}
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
                {isEditing ? t('form.save') : t('form.create')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
