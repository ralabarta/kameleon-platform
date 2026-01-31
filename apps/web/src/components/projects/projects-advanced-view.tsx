'use client';

/**
 * ProjectsAdvancedView Component
 *
 * Main view component for enhanced project management with grid/list views,
 * filters, sections (recent, pinned, all), and sorting.
 */

import { useState, useEffect, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { trpc } from '@/lib/trpc';
import { ProjectCardEnhanced } from './project-card-enhanced';
import { ProjectListItem } from './project-list-item';
import { ProjectForm } from './project-form';
import { PermissionGate } from '@/components/rbac';
import { PLATFORM_PERMISSIONS } from '@kameleon/platform-types';
import {
  Grid3X3,
  List,
  Filter,
  Plus,
  Archive,
  Search,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Star,
  FolderOpen,
  X,
} from 'lucide-react';

type ViewMode = 'grid' | 'list';
type SortBy = 'newest' | 'oldest' | 'name' | 'lastAccessed';

const SORT_OPTIONS: { value: SortBy; labelKey: string }[] = [
  { value: 'newest', labelKey: 'newest' },
  { value: 'oldest', labelKey: 'oldest' },
  { value: 'name', labelKey: 'name' },
  { value: 'lastAccessed', labelKey: 'lastAccessed' },
];

// Section component to handle collapsible project sections
function ProjectSection({
  title,
  icon,
  projects,
  defaultOpen = true,
  viewMode,
  onEdit,
  onRefresh,
}: {
  title: string;
  icon: React.ReactNode;
  projects: Array<{
    id: string;
    name: string;
    description: string | null;
    codePrefix: string;
    color: string | null;
    archivedAt: string | null;
    createdAt: string;
    methodology?: { id: string; name: string } | null;
    _count?: { workItems: number; members: number };
    isPinned: boolean;
    lastAccessedAt: string | null;
    stats: {
      totalTasks: number;
      completedTasks: number;
      overdueTasks: number;
      completionPercentage: number;
    };
  }>;
  defaultOpen?: boolean;
  viewMode: ViewMode;
  onEdit: (id: string) => void;
  onRefresh: () => void;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  if (projects.length === 0) return null;

  return (
    <div className="mb-8">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 mb-4 text-lg font-semibold text-foreground hover:text-primary transition-colors"
      >
        {icon}
        {title}
        {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
        <span className="text-sm font-normal text-muted-foreground">({projects.length})</span>
      </button>

      {isOpen &&
        (viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((project) => (
              <ProjectCardEnhanced
                key={project.id}
                project={{
                  ...project,
                  archivedAt: project.archivedAt ? new Date(project.archivedAt) : null,
                  createdAt: new Date(project.createdAt),
                }}
                isPinned={project.isPinned}
                lastAccessedAt={project.lastAccessedAt ? new Date(project.lastAccessedAt) : null}
                stats={project.stats}
                onEdit={() => onEdit(project.id)}
                onRefresh={onRefresh}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {projects.map((project) => (
              <ProjectListItem
                key={project.id}
                project={{
                  ...project,
                  archivedAt: project.archivedAt ? new Date(project.archivedAt) : null,
                  createdAt: new Date(project.createdAt),
                }}
                isPinned={project.isPinned}
                lastAccessedAt={project.lastAccessedAt ? new Date(project.lastAccessedAt) : null}
                stats={project.stats}
                onEdit={() => onEdit(project.id)}
                onRefresh={onRefresh}
              />
            ))}
          </div>
        ))}
    </div>
  );
}

export function ProjectsAdvancedView() {
  const t = useTranslations('projects');

  // View state
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [showFilters, setShowFilters] = useState(false);
  const [includeArchived, setIncludeArchived] = useState(false);

  // Filter state
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortBy>('newest');

  // Form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);

  // Load view mode from localStorage
  useEffect(() => {
    const savedViewMode = localStorage.getItem('projectsViewMode') as ViewMode;
    if (savedViewMode) {
      setViewMode(savedViewMode);
    }
  }, []);

  // Save view mode to localStorage
  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem('projectsViewMode', mode);
  };

  // Fetch projects
  const { data, isLoading, refetch } = trpc.projects.listEnhanced.useQuery({
    search: search || undefined,
    includeArchived,
    dateFrom: dateFrom ? new Date(dateFrom) : undefined,
    dateTo: dateTo ? new Date(dateTo) : undefined,
    sortBy,
  });

  const hasActiveFilters = useMemo(
    () => search || dateFrom || dateTo || includeArchived,
    [search, dateFrom, dateTo, includeArchived]
  );

  const clearFilters = () => {
    setSearch('');
    setDateFrom('');
    setDateTo('');
    setIncludeArchived(false);
  };

  const handleCreateNew = () => {
    setEditingProjectId(null);
    setIsFormOpen(true);
  };

  const handleEdit = (projectId: string) => {
    setEditingProjectId(projectId);
    setIsFormOpen(true);
  };

  const handleFormClose = () => {
    setIsFormOpen(false);
    setEditingProjectId(null);
  };

  const handleFormSuccess = () => {
    handleFormClose();
    refetch();
  };

  // Derived project lists
  const recentProjects = data?.recent ?? [];
  const pinnedProjects = data?.pinned ?? [];
  const allProjects = data?.all ?? [];
  const hasSections = recentProjects.length > 0 || pinnedProjects.length > 0;

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
          <p className="text-muted-foreground">
            Showing {data?.total || 0} of {(data?.total || 0) + (data?.archivedCount || 0)} projects
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View Archived Toggle */}
          <button
            onClick={() => setIncludeArchived(!includeArchived)}
            className={`flex items-center gap-2 px-4 py-2 border rounded-lg text-sm transition-colors ${
              includeArchived ? 'bg-accent border-primary' : 'hover:bg-accent'
            }`}
          >
            <Archive className="h-4 w-4" />
            {t('filters.viewArchived')}
          </button>

          {/* Create Project Button */}
          <PermissionGate permission={PLATFORM_PERMISSIONS.PROJECT_CREATE}>
            <button
              onClick={handleCreateNew}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              <Plus className="h-4 w-4" />
              {t('view.manual')}
            </button>
          </PermissionGate>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center justify-between mb-4 gap-4">
        {/* Left side - Filters toggle */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-2 px-3 py-2 border rounded-lg text-sm transition-colors ${
            showFilters ? 'bg-accent border-primary' : 'hover:bg-accent'
          }`}
        >
          <Filter className="h-4 w-4" />
          {t('filters.title')}
          {hasActiveFilters && (
            <span className="ml-1 px-1.5 py-0.5 bg-primary text-primary-foreground text-xs rounded-full">
              {[search, dateFrom, dateTo, includeArchived].filter(Boolean).length}
            </span>
          )}
          {showFilters ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {/* Right side - View toggle and Sort */}
        <div className="flex items-center gap-2">
          {/* View Toggle */}
          <div className="flex items-center border rounded-lg overflow-hidden">
            <button
              onClick={() => handleViewModeChange('grid')}
              className={`p-2 transition-colors ${viewMode === 'grid' ? 'bg-accent' : 'hover:bg-accent'}`}
              title="Grid view"
            >
              <Grid3X3 className="h-4 w-4" />
            </button>
            <button
              onClick={() => handleViewModeChange('list')}
              className={`p-2 transition-colors ${viewMode === 'list' ? 'bg-accent' : 'hover:bg-accent'}`}
              title="List view"
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          {/* Sort Dropdown */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortBy)}
            className="px-3 py-2 border rounded-lg text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(`sort.${option.labelKey}`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Collapsible Filters Panel */}
      {showFilters && (
        <div className="mb-6 p-4 bg-muted/30 border rounded-lg">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div>
              <label className="text-sm font-medium mb-1 block">{t('filters.search')}</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder={t('filters.searchPlaceholder')}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>

            {/* Date Range */}
            <div>
              <label className="text-sm font-medium mb-1 block flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                {t('filters.dateRange')}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="flex-1 px-3 py-2 border rounded-lg text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
                <span className="text-muted-foreground">{t('filters.to')}</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="flex-1 px-3 py-2 border rounded-lg text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>

            {/* Clear Filters */}
            {hasActiveFilters && (
              <div className="flex items-end">
                <button
                  onClick={clearFilters}
                  className="flex items-center gap-1 px-3 py-2 text-sm text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                >
                  <X className="h-4 w-4" />
                  {t('filters.clear')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="animate-pulse bg-muted rounded-xl h-48" />
          ))}
        </div>
      )}

      {/* Content */}
      {!isLoading && data && (
        <>
          {/* Recently Accessed Section */}
          <ProjectSection
            title={t('sections.recent')}
            icon={<Clock className="h-5 w-5" />}
            projects={recentProjects}
            defaultOpen={true}
            viewMode={viewMode}
            onEdit={handleEdit}
            onRefresh={refetch}
          />

          {/* Pinned Projects Section */}
          <ProjectSection
            title={t('sections.pinned')}
            icon={<Star className="h-5 w-5 text-amber-500" />}
            projects={pinnedProjects}
            defaultOpen={true}
            viewMode={viewMode}
            onEdit={handleEdit}
            onRefresh={refetch}
          />

          {/* All Projects Section */}
          {hasSections ? (
            <ProjectSection
              title={t('sections.all')}
              icon={<FolderOpen className="h-5 w-5" />}
              projects={allProjects}
              defaultOpen={true}
              viewMode={viewMode}
              onEdit={handleEdit}
              onRefresh={refetch}
            />
          ) : // If no sections, show all projects directly
          viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {allProjects.map((project) => (
                <ProjectCardEnhanced
                  key={project.id}
                  project={{
                    ...project,
                    archivedAt: project.archivedAt ? new Date(project.archivedAt) : null,
                    createdAt: new Date(project.createdAt),
                  }}
                  isPinned={project.isPinned}
                  lastAccessedAt={project.lastAccessedAt ? new Date(project.lastAccessedAt) : null}
                  stats={project.stats}
                  onEdit={() => handleEdit(project.id)}
                  onRefresh={refetch}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {allProjects.map((project) => (
                <ProjectListItem
                  key={project.id}
                  project={{
                    ...project,
                    archivedAt: project.archivedAt ? new Date(project.archivedAt) : null,
                    createdAt: new Date(project.createdAt),
                  }}
                  isPinned={project.isPinned}
                  lastAccessedAt={project.lastAccessedAt ? new Date(project.lastAccessedAt) : null}
                  stats={project.stats}
                  onEdit={() => handleEdit(project.id)}
                  onRefresh={refetch}
                />
              ))}
            </div>
          )}

          {/* Empty State */}
          {allProjects.length === 0 && (
            <div className="text-center py-12 bg-muted/30 rounded-lg border">
              <FolderOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">{t('empty.title')}</h3>
              <p className="text-muted-foreground mb-4">{t('empty.description')}</p>
              <PermissionGate permission={PLATFORM_PERMISSIONS.PROJECT_CREATE}>
                <button
                  onClick={handleCreateNew}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  {t('create')}
                </button>
              </PermissionGate>
            </div>
          )}
        </>
      )}

      {/* Create/Edit Form Modal */}
      {isFormOpen && (
        <ProjectForm
          projectId={editingProjectId}
          onClose={handleFormClose}
          onSuccess={handleFormSuccess}
        />
      )}
    </div>
  );
}
