'use client';

/**
 * ProjectCardEnhanced Component
 *
 * Enhanced project card for grid view with actions menu, pinning, and stats.
 */

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { useHasPermission } from '@/lib/permission-context';
import { PLATFORM_PERMISSIONS } from '@kameleon/platform-types';
import {
  FolderOpen,
  Star,
  MoreVertical,
  Edit,
  Copy,
  Palette,
  Archive,
  Trash2,
  CheckCircle,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';

// Default project colors
const PROJECT_COLORS = [
  '#3B82F6', // Blue
  '#10B981', // Green
  '#F59E0B', // Amber
  '#EF4444', // Red
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#06B6D4', // Cyan
  '#F97316', // Orange
];

interface ProjectStats {
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  completionPercentage: number;
}

interface ProjectCardEnhancedProps {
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

export function ProjectCardEnhanced({
  project,
  isPinned,
  stats,
  onEdit,
  onRefresh,
}: ProjectCardEnhancedProps) {
  const t = useTranslations('projects');
  const [showMenu, setShowMenu] = useState(false);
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

  const restoreMutation = trpc.projects.restore.useMutation({
    onSuccess: () => {
      onRefresh();
      toast.success('Project restored');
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

  const handleColorChange = (color: string) => {
    changeColorMutation.mutate({ projectId: project.id, color });
  };

  const handleArchive = () => {
    setShowMenu(false);
    if (isArchived) {
      restoreMutation.mutate({ projectId: project.id });
    } else {
      archiveMutation.mutate({ projectId: project.id });
    }
  };

  const handleDelete = () => {
    setShowMenu(false);
    if (confirm('Are you sure you want to delete this project? This action cannot be undone.')) {
      deleteMutation.mutate({ projectId: project.id });
    }
  };

  return (
    <div
      className={`relative group bg-card rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-200 cursor-pointer ${
        isArchived ? 'opacity-60' : ''
      }`}
      style={{ borderLeft: `4px solid ${projectColor}` }}
      onClick={handleNavigate}
    >
      {/* Header with Icon and Actions */}
      <div className="p-4 pb-2">
        <div className="flex items-start justify-between mb-3">
          {/* Project Icon */}
          <div
            className="w-12 h-12 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: projectColor }}
          >
            <FolderOpen className="h-6 w-6 text-white" />
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1">
            {/* Pin Button */}
            <button
              onClick={handlePin}
              className={`p-1.5 rounded-lg transition-colors ${
                isPinned
                  ? 'text-amber-500 hover:bg-amber-50'
                  : 'text-muted-foreground hover:bg-accent opacity-0 group-hover:opacity-100'
              }`}
              title={isPinned ? 'Unpin' : 'Pin'}
            >
              <Star className={`h-5 w-5 ${isPinned ? 'fill-current' : ''}`} />
            </button>

            {/* Menu Button - Only visible to Admins */}
            {canManageProjects && (
              <div className="relative">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowMenu(!showMenu);
                  }}
                  className="p-1.5 rounded-lg text-muted-foreground hover:bg-accent opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <MoreVertical className="h-5 w-5" />
                </button>

                {/* Dropdown Menu */}
                {showMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowMenu(false);
                      }}
                    />
                    <div className="absolute right-0 mt-1 w-44 bg-popover border rounded-lg shadow-lg py-1 z-20">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowMenu(false);
                          onEdit();
                        }}
                        className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent"
                      >
                        <Edit className="h-4 w-4" />
                        {t('actions.edit')}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowMenu(false);
                          // TODO: Open duplicate modal
                        }}
                        className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent"
                      >
                        <Copy className="h-4 w-4" />
                        {t('actions.duplicate') || 'Duplicate'}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowMenu(false);
                          setShowColorPicker(true);
                        }}
                        className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent"
                      >
                        <Palette className="h-4 w-4" />
                        {t('actions.changeColor') || 'Change Color'}
                      </button>
                      <hr className="my-1" />
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleArchive();
                        }}
                        className="flex items-center gap-2 w-full px-3 py-2 text-sm text-amber-600 hover:bg-accent"
                      >
                        <Archive className="h-4 w-4" />
                        {isArchived ? t('actions.restore') : t('actions.archive')}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete();
                        }}
                        className="flex items-center gap-2 w-full px-3 py-2 text-sm text-destructive hover:bg-accent"
                      >
                        <Trash2 className="h-4 w-4" />
                        {t('actions.delete')}
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
        {/* Project Name */}
        <h3 className="font-semibold text-foreground mb-1 line-clamp-1">{project.name}</h3>

        {/* Description */}
        {project.description && (
          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{project.description}</p>
        )}
      </div>

      {/* Stats Section */}
      <div className="px-4 py-3 bg-muted/30 border-t">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-muted-foreground">
            {stats.totalTasks} {t('stats.tasks') || 'tasks'}
          </span>
          <span className="text-sm font-medium">{stats.completionPercentage}%</span>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 bg-muted rounded-full overflow-hidden mb-2">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${stats.completionPercentage}%`,
              backgroundColor: projectColor,
            }}
          />
        </div>

        {/* Task Counts */}
        <div className="flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1 text-green-600">
            <CheckCircle className="h-3 w-3" />
            {stats.completedTasks}
          </span>
          {stats.overdueTasks > 0 && (
            <span className="flex items-center gap-1 text-red-500">
              <AlertCircle className="h-3 w-3" />
              {stats.overdueTasks}
            </span>
          )}
        </div>
      </div>

      {/* Open Dashboard Link */}
      <div className="px-4 py-2 border-t">
        <button
          onClick={handleNavigate}
          className="flex items-center justify-between w-full text-sm font-medium text-primary hover:underline"
        >
          {t('actions.openDashboard') || 'Open Dashboard'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Color Picker Modal */}
      {showColorPicker && (
        <>
          <div
            className="fixed inset-0 bg-black/50 z-40"
            onClick={(e) => {
              e.stopPropagation();
              setShowColorPicker(false);
            }}
          />
          <div
            className="absolute top-16 right-4 bg-popover border rounded-lg shadow-xl p-3 z-50"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-sm font-medium mb-2">{t('actions.changeColor') || 'Choose Color'}</p>
            <div className="grid grid-cols-4 gap-2">
              {PROJECT_COLORS.map((color) => (
                <button
                  key={color}
                  onClick={() => handleColorChange(color)}
                  className={`w-8 h-8 rounded-lg border-2 transition-transform hover:scale-110 ${
                    projectColor === color ? 'border-foreground' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
