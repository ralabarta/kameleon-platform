'use client';

/**
 * Project Detail Page
 *
 * Shows project details with tabs for Board, List, Time, Financials.
 */

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useTranslations } from 'next-intl';
import { trpc, RouterOutputs } from '@/lib/trpc';
import { AppShell } from '@/components/layout/app-shell';
import { useHasPermission } from '@/components/rbac';
import { PLATFORM_PERMISSIONS } from '@kameleon/platform-types';
import {
  ArrowLeft,
  Settings,
  Users,
  LayoutGrid,
  List,
  Clock,
  DollarSign,
  Plus,
  Loader2,
  Trash2,
  Edit2,
  FolderOpen,
  GitBranch,
  CheckCircle,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import Link from 'next/link';

import { WorkItemBoard } from '@/components/projects/work-item-board';
import { WorkItemList } from '@/components/projects/work-item-list';
import { WorkItemDetail } from '@/components/projects/work-item-detail';
import { WorkItemForm } from '@/components/projects/work-item-form';
import { TimeEntryList } from '@/components/projects/time-entry-list';
import { FinancialsTab } from '@/components/projects/financials-tab';
import { ProjectMembersDialog } from '@/components/projects/project-members-dialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

type TabType = 'board' | 'list' | 'time' | 'financials' | 'settings';

// Global Default Kanban Workflow (seeded in DB)
const GLOBAL_DEFAULT_WORKFLOW_ID = '00000000-0000-0000-0000-000000000001';

const COMMON_TIMEZONES = [
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'America/New_York', label: 'America/New_York (EST/EDT)' },
  { value: 'America/Chicago', label: 'America/Chicago (CST/CDT)' },
  { value: 'America/Denver', label: 'America/Denver (MST/MDT)' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles (PST/PDT)' },
  { value: 'America/Sao_Paulo', label: 'America/Sao_Paulo (BRT)' },
  { value: 'America/Argentina/Buenos_Aires', label: 'America/Buenos_Aires (ART)' },
  { value: 'America/Mexico_City', label: 'America/Mexico_City (CST)' },
  { value: 'America/Bogota', label: 'America/Bogota (COT)' },
  { value: 'America/Lima', label: 'America/Lima (PET)' },
  { value: 'America/Santiago', label: 'America/Santiago (CLT)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
  { value: 'Europe/Paris', label: 'Europe/Paris (CET/CEST)' },
  { value: 'Europe/Berlin', label: 'Europe/Berlin (CET/CEST)' },
  { value: 'Europe/Madrid', label: 'Europe/Madrid (CET/CEST)' },
  { value: 'Europe/Rome', label: 'Europe/Rome (CET/CEST)' },
  { value: 'Europe/Amsterdam', label: 'Europe/Amsterdam (CET/CEST)' },
  { value: 'Europe/Moscow', label: 'Europe/Moscow (MSK)' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo (JST)' },
  { value: 'Asia/Shanghai', label: 'Asia/Shanghai (CST)' },
  { value: 'Asia/Hong_Kong', label: 'Asia/Hong_Kong (HKT)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (SGT)' },
  { value: 'Asia/Dubai', label: 'Asia/Dubai (GST)' },
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST)' },
  { value: 'Asia/Seoul', label: 'Asia/Seoul (KST)' },
  { value: 'Australia/Sydney', label: 'Australia/Sydney (AEST/AEDT)' },
  { value: 'Australia/Melbourne', label: 'Australia/Melbourne (AEST/AEDT)' },
  { value: 'Pacific/Auckland', label: 'Pacific/Auckland (NZST/NZDT)' },
];

export default function ProjectDetailPage() {
  const params = useParams();
  const projectId = params.id as string;
  const t = useTranslations('projects');

  const [activeTab, setActiveTab] = useState<TabType>('board');
  const [selectedWorkItemId, setSelectedWorkItemId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingWorkItemId, setEditingWorkItemId] = useState<string | null>(null);
  const [isMembersDialogOpen, setIsMembersDialogOpen] = useState(false);

  // Check if user can manage project (Admin only)
  const canManageProject = useHasPermission(PLATFORM_PERMISSIONS.PROJECT_EDIT);

  const {
    data: project,
    isLoading,
    error,
  } = trpc.projects.getById.useQuery({
    projectId,
  });

  // Fetch work item data for editing
  const { data: editingWorkItem } = trpc.workItems.getById.useQuery(
    { workItemId: editingWorkItemId! },
    { enabled: !!editingWorkItemId }
  );

  // Handle edit button click from WorkItemDetail
  const handleEditWorkItem = (workItemId: string) => {
    setSelectedWorkItemId(null); // Close detail sheet
    setEditingWorkItemId(workItemId); // Set editing ID
    setIsFormOpen(true); // Open form
  };

  // Handle form close - reset editing state
  const handleFormClose = (open: boolean) => {
    setIsFormOpen(open);
    if (!open) {
      setEditingWorkItemId(null);
    }
  };

  if (isLoading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AppShell>
    );
  }

  if (error || !project) {
    return (
      <AppShell>
        <div className="p-8">
          <div className="text-center py-12 bg-muted/30 rounded-lg border">
            <h3 className="text-lg font-medium text-foreground mb-2">{t('notFound.title')}</h3>
            <p className="text-muted-foreground mb-4">{t('notFound.description')}</p>
            <Link href="/projects" className="text-primary hover:underline">
              {t('notFound.backToList')}
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const allTabs = [
    { id: 'board' as const, icon: LayoutGrid, label: t('tabs.board') },
    { id: 'list' as const, icon: List, label: t('tabs.list') },
    { id: 'time' as const, icon: Clock, label: t('tabs.time') },
    { id: 'financials' as const, icon: DollarSign, label: t('tabs.financials'), adminOnly: true },
    { id: 'settings' as const, icon: Settings, label: t('tabs.settings'), adminOnly: true },
  ];

  // Filter tabs - hide admin-only tabs for Members
  const tabs = allTabs.filter((tab) => !tab.adminOnly || canManageProject);

  const handleWorkItemClick = (id: string) => {
    setSelectedWorkItemId(id);
  };

  return (
    <AppShell>
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="border-b bg-background px-6 py-4">
          <div className="flex items-center gap-4 mb-4">
            <Link href="/projects" className="p-2 hover:bg-accent rounded-md">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-primary/10 text-primary text-sm font-mono rounded">
                  {project.codePrefix}
                </span>
                <h1 className="text-xl font-bold">{project.name}</h1>
              </div>
              {project.description && (
                <p className="text-sm text-muted-foreground mt-1">{project.description}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsMembersDialogOpen(true)}
                className="flex items-center gap-2 px-3 py-1.5 text-sm border rounded-md hover:bg-accent"
              >
                <Users className="h-4 w-4" />
                {project._count?.members || 0} {t('membersCount')}
              </button>
              <Button
                onClick={() => {
                  setEditingWorkItemId(null);
                  setIsFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                {t('createWorkItem')}
              </Button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2 text-sm rounded-md transition-colors ${
                    isActive
                      ? 'bg-primary/10 text-primary font-medium'
                      : 'text-muted-foreground hover:bg-accent'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-auto p-6">
          {activeTab === 'board' && (
            <WorkItemBoard
              projectId={projectId}
              onWorkItemClick={handleWorkItemClick}
              canManage={canManageProject}
            />
          )}
          {activeTab === 'list' && (
            <WorkItemList projectId={projectId} onWorkItemClick={handleWorkItemClick} />
          )}
          {activeTab === 'time' && <TimeEntryList projectId={projectId} showApprovalActions />}
          {activeTab === 'financials' && <FinancialsTab projectId={projectId} />}
          {activeTab === 'settings' && <SettingsView project={project} />}
        </div>
      </div>

      {/* Work Item Detail Sheet */}
      <WorkItemDetail
        workItemId={selectedWorkItemId}
        onClose={() => setSelectedWorkItemId(null)}
        onEdit={handleEditWorkItem}
      />

      {/* Work Item Create/Edit Form */}
      <WorkItemForm
        projectId={projectId}
        open={isFormOpen}
        onOpenChange={handleFormClose}
        workItem={
          editingWorkItem
            ? {
                id: editingWorkItem.id,
                title: editingWorkItem.title,
                description: editingWorkItem.description,
                typeId: editingWorkItem.typeId,
                stateId: editingWorkItem.stateId,
                priority: editingWorkItem.priority,
                assigneeId: editingWorkItem.assigneeId,
                containerId: editingWorkItem.containerId,
                estimateMinutes: editingWorkItem.estimateMinutes,
                dueDate: editingWorkItem.dueDate,
              }
            : undefined
        }
      />

      <ProjectMembersDialog
        projectId={projectId}
        open={isMembersDialogOpen}
        onOpenChange={setIsMembersDialogOpen}
      />
    </AppShell>
  );
}

// Type for project from API
type ProjectData = NonNullable<RouterOutputs['projects']['getById']>;

function SettingsView({ project }: { project: ProjectData }) {
  const t = useTranslations('projects');

  return (
    <div className="max-w-4xl space-y-6">
      <Tabs defaultValue="general" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="general" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            {t('settings.general')}
          </TabsTrigger>
          <TabsTrigger value="containers" className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4" />
            Containers
          </TabsTrigger>
          <TabsTrigger value="workflow" className="flex items-center gap-2">
            <GitBranch className="h-4 w-4" />
            Workflow
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="mt-6">
          <GeneralSettingsSection project={project} />
        </TabsContent>

        <TabsContent value="containers" className="mt-6">
          <ContainersSection projectId={project.id} />
        </TabsContent>

        <TabsContent value="workflow" className="mt-6">
          <WorkflowSection project={project} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function GeneralSettingsSection({ project }: { project: ProjectData }) {
  const t = useTranslations('projects');
  const utils = trpc.useUtils();

  const { data: currencies } = trpc.masterdata.listActiveCurrencies.useQuery();

  const [formData, setFormData] = useState({
    name: project.name,
    description: project.description || '',
    currency: project.currency,
    timezone: project.timezone,
  });
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    setFormData({
      name: project.name,
      description: project.description || '',
      currency: project.currency,
      timezone: project.timezone,
    });
    setIsDirty(false);
  }, [project]);

  const updateMutation = trpc.projects.update.useMutation({
    onSuccess: () => {
      toast.success(t('settings.updateSuccess'));
      utils.projects.getById.invalidate({ projectId: project.id });
      setIsDirty(false);
    },
    onError: (error) => {
      toast.error(t('settings.updateError'), { description: error.message });
    },
  });

  const handleChange = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setIsDirty(true);
  };

  const handleSave = () => {
    updateMutation.mutate({
      projectId: project.id,
      name: formData.name,
      description: formData.description || null,
      currency: formData.currency,
      timezone: formData.timezone,
    });
  };

  const handleReset = () => {
    setFormData({
      name: project.name,
      description: project.description || '',
      currency: project.currency,
      timezone: project.timezone,
    });
    setIsDirty(false);
  };

  return (
    <div className="bg-card border rounded-lg p-6">
      <h3 className="font-semibold mb-4">{t('settings.general')}</h3>
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">{t('settings.name')}</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => handleChange('name', e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="description">{t('settings.description')}</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => handleChange('description', e.target.value)}
            rows={3}
          />
        </div>
        <div>
          <Label className="text-sm text-muted-foreground">{t('settings.codePrefix')}</Label>
          <p className="font-mono mt-1">{project.codePrefix}</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="currency">{t('settings.currency')}</Label>
          <Select
            value={formData.currency}
            onValueChange={(value) => handleChange('currency', value)}
          >
            <SelectTrigger className="w-48">
              <SelectValue placeholder={t('settings.selectCurrency')} />
            </SelectTrigger>
            <SelectContent>
              {currencies?.map((currency) => (
                <SelectItem key={currency.id} value={currency.code}>
                  {currency.code} - {currency.name} ({currency.symbol})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="timezone">{t('settings.timezone')}</Label>
          <Select
            value={formData.timezone}
            onValueChange={(value) => handleChange('timezone', value)}
          >
            <SelectTrigger className="w-64">
              <SelectValue placeholder={t('settings.selectTimezone')} />
            </SelectTrigger>
            <SelectContent>
              {COMMON_TIMEZONES.map((tz) => (
                <SelectItem key={tz.value} value={tz.value}>
                  {tz.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {isDirty && (
        <div className="flex gap-2 mt-6 pt-4 border-t">
          <Button onClick={handleSave} disabled={updateMutation.isPending}>
            {updateMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {t('form.save')}
          </Button>
          <Button variant="outline" onClick={handleReset} disabled={updateMutation.isPending}>
            {t('form.cancel')}
          </Button>
        </div>
      )}
    </div>
  );
}

const CONTAINER_TYPES = [
  'phase',
  'stage',
  'epic',
  'sprint',
  'board_column',
  'milestone',
  'custom',
] as const;

type ContainerType = (typeof CONTAINER_TYPES)[number];

function ContainersSection({ projectId }: { projectId: string }) {
  const t = useTranslations('projects');
  const utils = trpc.useUtils();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingContainer, setEditingContainer] = useState<{
    id: string;
    name: string;
    description: string | null;
    containerType: ContainerType;
  } | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    containerType: 'phase' as ContainerType,
  });

  const { data: containers, isLoading } = trpc.projects.listContainers.useQuery({ projectId });

  const createMutation = trpc.projects.createContainer.useMutation({
    onSuccess: () => {
      toast.success(t('container.create') + ' - Success');
      utils.projects.listContainers.invalidate({ projectId });
      setIsCreateOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast.error('Failed to create container', { description: error.message });
    },
  });

  const updateMutation = trpc.projects.updateContainer.useMutation({
    onSuccess: () => {
      toast.success('Container updated');
      utils.projects.listContainers.invalidate({ projectId });
      setEditingContainer(null);
      resetForm();
    },
    onError: (error) => {
      toast.error('Failed to update container', { description: error.message });
    },
  });

  const deleteMutation = trpc.projects.deleteContainer.useMutation({
    onSuccess: () => {
      toast.success('Container deleted');
      utils.projects.listContainers.invalidate({ projectId });
    },
    onError: (error) => {
      toast.error('Failed to delete container', { description: error.message });
    },
  });

  const closeMutation = trpc.projects.closeContainer.useMutation({
    onSuccess: () => {
      toast.success('Container status updated');
      utils.projects.listContainers.invalidate({ projectId });
    },
    onError: (error) => {
      toast.error('Failed to update container', { description: error.message });
    },
  });

  const resetForm = () => {
    setFormData({ name: '', description: '', containerType: 'phase' });
  };

  const handleCreate = () => {
    createMutation.mutate({
      projectId,
      name: formData.name,
      description: formData.description || undefined,
      containerType: formData.containerType,
    });
  };

  const handleUpdate = () => {
    if (!editingContainer) return;
    updateMutation.mutate({
      containerId: editingContainer.id,
      name: formData.name,
      description: formData.description || null,
    });
  };

  const openEdit = (container: NonNullable<typeof containers>[number]) => {
    setFormData({
      name: container.name,
      description: container.description || '',
      containerType: container.containerType as ContainerType,
    });
    setEditingContainer({
      id: container.id,
      name: container.name,
      description: container.description,
      containerType: container.containerType as ContainerType,
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold">Containers</h3>
          <p className="text-sm text-muted-foreground">
            Organize work items into phases, sprints, epics, and more.
          </p>
        </div>
        <Button onClick={() => setIsCreateOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          {t('container.create')}
        </Button>
      </div>

      {containers && containers.length > 0 ? (
        <div className="bg-card border rounded-lg divide-y">
          {containers.map((container) => (
            <div key={container.id} className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FolderOpen className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{container.name}</span>
                    <Badge variant="outline" className="text-xs">
                      {container.containerType}
                    </Badge>
                    {container.isClosed && (
                      <Badge variant="secondary" className="text-xs">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Closed
                      </Badge>
                    )}
                  </div>
                  {container.description && (
                    <p className="text-sm text-muted-foreground mt-0.5">{container.description}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => closeMutation.mutate({ containerId: container.id })}
                  disabled={closeMutation.isPending}
                >
                  {container.isClosed ? (
                    <XCircle className="h-4 w-4" />
                  ) : (
                    <CheckCircle className="h-4 w-4" />
                  )}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => openEdit(container)}>
                  <Edit2 className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteMutation.mutate({ containerId: container.id })}
                  disabled={deleteMutation.isPending}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-muted/30 border rounded-lg p-8 text-center">
          <FolderOpen className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
          <p className="text-muted-foreground">No containers yet</p>
          <p className="text-sm text-muted-foreground">
            Create containers to organize your work items.
          </p>
        </div>
      )}

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('container.create')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>{t('container.type')}</Label>
              <Select
                value={formData.containerType}
                onValueChange={(v) =>
                  setFormData((p) => ({ ...p, containerType: v as ContainerType }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CONTAINER_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type.replace('_', ' ')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t('container.name')}</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                placeholder={t('container.namePlaceholder')}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('container.description')}</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                placeholder={t('container.descriptionPlaceholder')}
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
              {t('form.cancel')}
            </Button>
            <Button onClick={handleCreate} disabled={!formData.name || createMutation.isPending}>
              {createMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {t('form.create')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editingContainer} onOpenChange={(open) => !open && setEditingContainer(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('container.edit')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>{t('container.name')}</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('container.description')}</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingContainer(null)}>
              {t('form.cancel')}
            </Button>
            <Button onClick={handleUpdate} disabled={!formData.name || updateMutation.isPending}>
              {updateMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {t('form.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function WorkflowSection({ project }: { project: ProjectData }) {
  const t = useTranslations('projects');
  const utils = trpc.useUtils();

  const [isAddStateOpen, setIsAddStateOpen] = useState(false);
  const [editingState, setEditingState] = useState<{
    id: string;
    name: string;
    category: 'open' | 'in_progress' | 'done' | 'cancelled';
    color: string;
  } | null>(null);
  const [newState, setNewState] = useState({
    name: '',
    category: 'open' as 'open' | 'in_progress' | 'done' | 'cancelled',
    color: '#6b7280',
  });

  const workflowId =
    (project as unknown as { methodology?: { defaultWorkflowId?: string } })?.methodology
      ?.defaultWorkflowId || GLOBAL_DEFAULT_WORKFLOW_ID;

  const { data: workflow, isLoading } = trpc.workflows.getById.useQuery(
    { id: workflowId },
    { enabled: !!workflowId }
  );

  const addStateMutation = trpc.workflows.addState.useMutation({
    onSuccess: () => {
      toast.success(t('workflow.stateAdded'));
      utils.workflows.getById.invalidate({ id: workflowId });
      setIsAddStateOpen(false);
      setNewState({ name: '', category: 'open', color: '#6b7280' });
    },
    onError: (error) => {
      toast.error(t('workflow.stateError'), { description: error.message });
    },
  });

  const deleteStateMutation = trpc.workflows.deleteState.useMutation({
    onSuccess: () => {
      toast.success(t('workflow.stateDeleted'));
      utils.workflows.getById.invalidate({ id: workflowId });
    },
    onError: (error) => {
      toast.error(t('workflow.stateError'), { description: error.message });
    },
  });

  const updateStateMutation = trpc.workflows.updateState.useMutation({
    onSuccess: () => {
      toast.success(t('workflow.stateUpdated'));
      utils.workflows.getById.invalidate({ id: workflowId });
      setEditingState(null);
    },
    onError: (error) => {
      toast.error(t('workflow.stateError'), { description: error.message });
    },
  });

  const generateTransitionsMutation = trpc.workflows.generateAllTransitions.useMutation({
    onSuccess: () => {
      toast.success(t('workflow.syncSuccess'));
      utils.workflows.getById.invalidate({ id: workflowId });
    },
    onError: (error) => {
      toast.error('Failed to generate transitions', { description: error.message });
    },
  });

  const handleAddState = () => {
    addStateMutation.mutate({
      workflowId,
      name: newState.name,
      category: newState.category,
      color: newState.color,
    });
  };

  const categoryColors: Record<string, string> = {
    open: 'bg-gray-100 text-gray-800',
    in_progress: 'bg-blue-100 text-blue-800',
    done: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800',
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold">{t('workflow.title')}</h3>
          <p className="text-sm text-muted-foreground">{t('workflow.description')}</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => generateTransitionsMutation.mutate({ workflowId })}
            disabled={generateTransitionsMutation.isPending}
          >
            {generateTransitionsMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4 mr-2" />
            )}
            {t('workflow.generateTransitions')}
          </Button>
          <Button onClick={() => setIsAddStateOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            {t('workflow.addState')}
          </Button>
        </div>
      </div>

      <div className="bg-card border rounded-lg p-4">
        <h4 className="font-medium mb-3">{t('workflow.states')}</h4>
        {workflow?.states && workflow.states.length > 0 ? (
          <div className="space-y-2">
            {workflow.states
              .sort((a, b) => a.orderIndex - b.orderIndex)
              .map((state) => (
                <div
                  key={state.id}
                  className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: state.color || '#6b7280' }}
                    />
                    <span className="font-medium">{state.name}</span>
                    <Badge className={categoryColors[state.category] || ''}>
                      {state.category.replace('_', ' ')}
                    </Badge>
                    {state.isInitial && (
                      <Badge variant="outline" className="text-xs">
                        Initial
                      </Badge>
                    )}
                    {state.isTerminal && (
                      <Badge variant="outline" className="text-xs">
                        Terminal
                      </Badge>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setEditingState({
                          id: state.id,
                          name: state.name,
                          category: state.category as 'open' | 'in_progress' | 'done' | 'cancelled',
                          color: state.color || '#6b7280',
                        })
                      }
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteStateMutation.mutate({ stateId: state.id })}
                      disabled={deleteStateMutation.isPending || workflow.states.length <= 1}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">{t('workflow.noStates')}</p>
        )}
      </div>

      <div className="bg-card border rounded-lg p-4">
        <h4 className="font-medium mb-2">{t('workflow.transitions')}</h4>
        <p className="text-sm text-muted-foreground">
          {workflow?.transitions?.length || 0} transitions configured.{' '}
          <span className="text-xs">{t('workflow.generateTransitionsHint')}</span>
        </p>
      </div>

      <Dialog open={isAddStateOpen} onOpenChange={setIsAddStateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('workflow.addState')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>{t('workflow.stateName')}</Label>
              <Input
                value={newState.name}
                onChange={(e) => setNewState((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g., In Review"
              />
            </div>
            <div className="space-y-2">
              <Label>{t('workflow.stateCategory')}</Label>
              <Select
                value={newState.category}
                onValueChange={(v) =>
                  setNewState((p) => ({
                    ...p,
                    category: v as 'open' | 'in_progress' | 'done' | 'cancelled',
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">{t('board.categoryOpen')}</SelectItem>
                  <SelectItem value="in_progress">{t('board.categoryInProgress')}</SelectItem>
                  <SelectItem value="done">{t('board.categoryDone')}</SelectItem>
                  <SelectItem value="cancelled">{t('board.categoryCancelled')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Color</Label>
              <div className="flex gap-2">
                {['#6b7280', '#3b82f6', '#f59e0b', '#22c55e', '#ef4444', '#8b5cf6'].map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`w-8 h-8 rounded-full border-2 ${
                      newState.color === color ? 'border-primary' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => setNewState((p) => ({ ...p, color }))}
                  />
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddStateOpen(false)}>
              {t('form.cancel')}
            </Button>
            <Button
              onClick={handleAddState}
              disabled={!newState.name || addStateMutation.isPending}
            >
              {addStateMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {t('workflow.addState')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editingState} onOpenChange={(open) => !open && setEditingState(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('workflow.editState')}</DialogTitle>
          </DialogHeader>
          {editingState && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>{t('workflow.stateName')}</Label>
                <Input
                  value={editingState.name}
                  onChange={(e) =>
                    setEditingState((p) => (p ? { ...p, name: e.target.value } : null))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>{t('workflow.stateCategory')}</Label>
                <Select
                  value={editingState.category}
                  onValueChange={(v) =>
                    setEditingState((p) =>
                      p
                        ? { ...p, category: v as 'open' | 'in_progress' | 'done' | 'cancelled' }
                        : null
                    )
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">{t('board.categoryOpen')}</SelectItem>
                    <SelectItem value="in_progress">{t('board.categoryInProgress')}</SelectItem>
                    <SelectItem value="done">{t('board.categoryDone')}</SelectItem>
                    <SelectItem value="cancelled">{t('board.categoryCancelled')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Color</Label>
                <div className="flex gap-2">
                  {[
                    '#6b7280',
                    '#3b82f6',
                    '#f59e0b',
                    '#22c55e',
                    '#ef4444',
                    '#8b5cf6',
                    '#ec4899',
                    '#06b6d4',
                  ].map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`w-8 h-8 rounded-full border-2 ${
                        editingState.color === color ? 'border-primary' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: color }}
                      onClick={() => setEditingState((p) => (p ? { ...p, color } : null))}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingState(null)}>
              {t('form.cancel')}
            </Button>
            <Button
              onClick={() => {
                if (editingState) {
                  updateStateMutation.mutate({
                    stateId: editingState.id,
                    name: editingState.name,
                    category: editingState.category,
                    color: editingState.color,
                  });
                }
              }}
              disabled={!editingState?.name || updateStateMutation.isPending}
            >
              {updateStateMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {t('form.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
