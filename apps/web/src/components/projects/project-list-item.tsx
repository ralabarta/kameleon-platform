'use client';

/**
 * ProjectListItem Component
 *
 * List view item for projects with the same features as card but horizontal layout.
 */

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { useHasPermission } from '@/lib/permission-context';
import { PLATFORM_PERMISSIONS } from '@kameleon/platform-types';
import { FolderOpen, Star, Archive, Trash2, CheckCircle, AlertCircle } from 'lucide-react';

// Default project colors
const PROJECT_COLORS = [
  '#3B82F6',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#8B5CF6',
  '#EC4899',
  '#06B6D4',
  '#F97316',
];

interface ProjectStats {
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  completionPercentage: number;
}

interface ProjectListItemProps {
  project: {
    id: string;
    name: string;
    description: string | null;
    codePrefix: string;
    color: string | null;
    archivedAt: Date | null;
    createdAt: Date;
    methodology?: { id: string; name: string } | null;
    _count?: { workItems: number; members: number };
  };
  isPinned: boolean;
  lastAccessedAt: Date | null;
  stats: ProjectStats;
  onEdit: () => void;
  onRefresh: () => void;
}

export function ProjectListItem({
  project,
  isPinned,
  lastAccessedAt,
  stats,
  onRefresh,
}: ProjectListItemProps) {
  const t = useTranslations('projects');
  const [showColorPicker, setShowColorPicker] = useState(false);

  const isArchived = !!project.archivedAt;
  const projectColor = project.color || PROJECT_COLORS[0];

  // Check if user can manage projects (Admin only)
  const canManageProjects = useHasPermission(PLATFORM_PERMISSIONS.PROJECT_EDIT);

  // Mutations
  const togglePinMutation = trpc.projects.togglePin.useMutation({
    onSuccess: () => {
      onRefresh();
      toast.success(isPinned ? 'Project unpinned' : 'Project pinned');
    },
  });

  const changeColorMutation = trpc.projects.changeColor.useMutation({
    onSuccess: () => {
      onRefresh();
      setShowColorPicker(false);
      toast.success('Project color updated');
    },
  });

  const archiveMutation = trpc.projects.archive.useMutation({
    onSuccess: () => {
      onRefresh();
      toast.success('Project archived');
    },
  });

  const deleteMutation = trpc.projects.delete.useMutation({
    onSuccess: () => {
      onRefresh();
      toast.success('Project deleted');
    },
  });

  const recordAccessMutation = trpc.projects.recordAccess.useMutation();

  const handleNavigate = () => {
    recordAccessMutation.mutate({ projectId: project.id });
    window.location.href = `/projects/${project.id}`;
  };

  const handlePin = (e: React.MouseEvent) => {
    e.stopPropagation();
    togglePinMutation.mutate({ projectId: project.id });
  };

  const handleArchive = (e: React.MouseEvent) => {
    e.stopPropagation();
    archiveMutation.mutate({ projectId: project.id });
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this project?')) {
      deleteMutation.mutate({ projectId: project.id });
    }
  };

  const formatRelativeTime = (date: Date | null) => {
    if (!date) return '';
    const now = new Date();
    const diff = now.getTime() - new Date(date).getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return 'today';
    if (days === 1) return 'yesterday';
    if (days < 30) return `${days} days ago`;
    const months = Math.floor(days / 30);
    return `about ${months} month${months > 1 ? 's' : ''} ago`;
  };

  return (
    <div
      className={`relative flex items-center gap-4 p-4 bg-card rounded-xl border hover:shadow-md transition-all cursor-pointer ${
        isArchived ? 'opacity-60' : ''
      }`}
      style={{ borderLeftWidth: '4px', borderLeftColor: projectColor }}
      onClick={handleNavigate}
    >
      {/* Project Icon */}
      <div
        className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: projectColor }}
      >
        <FolderOpen className="h-5 w-5 text-white" />
      </div>

      {/* Project Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-foreground truncate">{project.name}</h3>
          {isPinned && <Star className="h-4 w-4 text-amber-500 fill-current flex-shrink-0" />}
        </div>
        {project.description && (
          <p className="text-sm text-muted-foreground truncate">{project.description}</p>
        )}
      </div>

      {/* Stats */}
      <div className="flex items-center gap-6 text-sm">
        <span className="text-muted-foreground whitespace-nowrap">
          {stats.totalTasks} {t('stats.tasks') || 'tasks'}
        </span>

        {/* Progress Bar */}
        <div className="w-20 flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                width: `${stats.completionPercentage}%`,
                backgroundColor: projectColor,
              }}
            />
          </div>
          <span className="text-xs font-medium">{stats.completionPercentage}%</span>
        </div>

        {/* Task Counts */}
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-green-600">
            <CheckCircle className="h-4 w-4" />
            {stats.completedTasks}
          </span>
          <span className="flex items-center gap-1 text-red-500">
            <AlertCircle className="h-4 w-4" />
            {stats.overdueTasks}
          </span>
        </div>

        {/* Last Accessed */}
        <span className="text-xs text-muted-foreground w-24 text-right">
          {formatRelativeTime(lastAccessedAt)}
        </span>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={handlePin}
          className={`p-1.5 rounded-lg transition-colors ${
            isPinned ? 'text-amber-500' : 'text-muted-foreground hover:bg-accent'
          }`}
          title={isPinned ? 'Unpin' : 'Pin'}
        >
          <Star className={`h-4 w-4 ${isPinned ? 'fill-current' : ''}`} />
        </button>
        {canManageProjects && (
          <>
            <button
              onClick={handleArchive}
              className="p-1.5 rounded-lg text-muted-foreground hover:bg-accent"
              title="Archive"
            >
              <Archive className="h-4 w-4" />
            </button>
            <button
              onClick={handleDelete}
              className="p-1.5 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              title="Delete"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      {/* Color Picker (hidden by default) */}
      {showColorPicker && (
        <div
          className="absolute top-full right-4 mt-1 bg-popover border rounded-lg shadow-xl p-3 z-50"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="grid grid-cols-4 gap-2">
            {PROJECT_COLORS.map((color) => (
              <button
                key={color}
                onClick={() => changeColorMutation.mutate({ projectId: project.id, color })}
                className={`w-6 h-6 rounded-md border-2 ${
                  projectColor === color ? 'border-foreground' : 'border-transparent'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
