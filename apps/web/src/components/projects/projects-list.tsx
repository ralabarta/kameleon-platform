'use client';

/**
 * Projects List Component
 *
 * Displays projects in a responsive grid with cards.
 */

import { useTranslations } from 'next-intl';
import { RouterOutputs } from '@/lib/trpc';
import { FolderOpen, Users, Calendar, ChevronLeft, ChevronRight, MoreHorizontal, Archive, Trash2, Edit } from 'lucide-react';
import { useState } from 'react';

// Use API-inferred type instead of manual interface
type Project = RouterOutputs['projects']['list']['projects'][number];

interface ProjectsListProps {
  projects: Project[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  isLoading: boolean;
  onEdit: (projectId: string) => void;
  onRefresh: () => void;
  onPageChange: (page: number) => void;
}

export function ProjectsList({
  projects,
  total,
  page,
  pageSize,
  totalPages,
  isLoading,
  onEdit,
  onRefresh: _onRefresh, // Prefixed - available for future use
  onPageChange,
}: ProjectsListProps) {
  const t = useTranslations('projects');

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="animate-pulse bg-muted rounded-lg h-40" />
        ))}
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="text-center py-12 bg-muted/30 rounded-lg border">
        <FolderOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-medium text-foreground mb-2">
          {t('empty.title')}
        </h3>
        <p className="text-muted-foreground">
          {t('empty.description')}
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            onEdit={() => onEdit(project.id)}
          />
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6 pt-4 border-t">
          <div className="text-sm text-muted-foreground">
            {t('pagination.showing', {
              start: (page - 1) * pageSize + 1,
              end: Math.min(page * pageSize, total),
              total,
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onPageChange(page - 1)}
              disabled={page === 1}
              className="p-2 border rounded-md hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="px-3 py-1 text-sm">
              {t('pagination.page', { current: page, total: totalPages })}
            </span>

            <button
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages}
              className="p-2 border rounded-md hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ================================
// Project Card
// ================================

interface ProjectCardProps {
  project: Project;
  onEdit: () => void;
}

function ProjectCard({ project, onEdit }: ProjectCardProps) {
  const t = useTranslations('projects');
  const [showMenu, setShowMenu] = useState(false);

  const isArchived = !!project.archivedAt;

  return (
    <div
      className={`relative group bg-card border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer ${
        isArchived ? 'opacity-60' : ''
      }`}
      onClick={() => {
        // Navigate to project detail
        window.location.href = `/projects/${project.id}`;
      }}
    >
      {/* Actions Menu */}
      <div className="absolute top-3 right-3">
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowMenu(!showMenu);
          }}
          className="p-1 rounded hover:bg-accent opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>

        {showMenu && (
          <div className="absolute right-0 mt-1 w-36 bg-popover border rounded-md shadow-lg py-1 z-10">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
                setShowMenu(false);
              }}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent"
            >
              <Edit className="h-4 w-4" />
              {t('actions.edit')}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                // TODO: Archive action
                setShowMenu(false);
              }}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent"
            >
              <Archive className="h-4 w-4" />
              {isArchived ? t('actions.restore') : t('actions.archive')}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                // TODO: Delete action
                setShowMenu(false);
              }}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-destructive hover:bg-accent"
            >
              <Trash2 className="h-4 w-4" />
              {t('actions.delete')}
            </button>
          </div>
        )}
      </div>

      {/* Code Prefix Badge */}
      <div className="flex items-center gap-2 mb-3">
        <span className="px-2 py-0.5 bg-primary/10 text-primary text-xs font-mono rounded">
          {project.codePrefix}
        </span>
        {project.methodology && (
          <span className="px-2 py-0.5 bg-muted text-muted-foreground text-xs rounded">
            {project.methodology.name}
          </span>
        )}
        {isArchived && (
          <span className="px-2 py-0.5 bg-orange-100 text-orange-700 text-xs rounded">
            {t('status.archived')}
          </span>
        )}
      </div>

      {/* Project Name */}
      <h3 className="font-semibold text-foreground mb-1 line-clamp-1">
        {project.name}
      </h3>

      {/* Description */}
      {project.description && (
        <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
          {project.description}
        </p>
      )}

      {/* Stats */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground mt-auto pt-3 border-t">
        {project._count && (
          <>
            <span className="flex items-center gap-1">
              <Users className="h-3 w-3" />
              {project._count.members}
            </span>
            <span>
              {project._count.workItems} {t('stats.items')}
            </span>
          </>
        )}
        <span className="flex items-center gap-1 ml-auto">
          <Calendar className="h-3 w-3" />
          {new Date(project.createdAt).toLocaleDateString()}
        </span>
      </div>
    </div>
  );
}
