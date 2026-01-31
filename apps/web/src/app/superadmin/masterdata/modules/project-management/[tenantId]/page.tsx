'use client';

/**
 * Tenant Projects Management Page
 *
 * Allows SuperAdmin to view and manage projects for a specific tenant.
 */

import { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { trpc } from '@/lib/trpc';
import {
  FolderKanban,
  ChevronLeft,
  Search,
  Building2,
  X,
  Loader2,
  Check,
  XCircle,
  ChevronsLeft,
  ChevronsRight,
  ChevronRight as ChevronRightIcon,
  Plus,
  Edit,
  Trash2,
  Eye,
} from 'lucide-react';
import { toast } from 'sonner';

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

interface ProjectFormData {
  name: string;
  description: string;
  codePrefix: string;
  currency: string;
  startDate: string;
  endDate: string;
  status?: string;
}

export default function TenantProjectsPage() {
  const params = useParams();
  const tenantId = params.tenantId as string;

  // Pagination and filters
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [includeArchived, setIncludeArchived] = useState(false);

  // Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<{
    id: string;
    data: ProjectFormData;
  } | null>(null);
  const [formData, setFormData] = useState<ProjectFormData>({
    name: '',
    description: '',
    codePrefix: '',
    currency: 'USD',
    startDate: '',
    endDate: '',
  });

  // Get tenant info
  const { data: tenantData } = trpc.superadmin.getTenants.useQuery({ pageSize: 100 });
  const tenant = tenantData?.tenants?.find((t) => t.id === tenantId);

  // Get projects via masterdata
  const {
    data: projectsData,
    isLoading,
    refetch,
  } = trpc.masterdata.listTenantProjects.useQuery({
    tenantId,
    page,
    pageSize,
    search: search || undefined,
    includeArchived,
  });

  const projects = projectsData?.data || [];
  const totalPages = projectsData?.totalPages || 1;
  const total = projectsData?.total || 0;

  // Mutations
  const createProject = trpc.masterdata.createTenantProject.useMutation({
    onSuccess: () => {
      toast.success('Project created successfully');
      closeForm();
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const updateProject = trpc.masterdata.updateTenantProject.useMutation({
    onSuccess: () => {
      toast.success('Project updated successfully');
      closeForm();
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteProject = trpc.masterdata.deleteTenantProject.useMutation({
    onSuccess: () => {
      toast.success('Project deleted successfully');
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const openCreateForm = () => {
    setEditingProject(null);
    setFormData({
      name: '',
      description: '',
      codePrefix: '',
      currency: 'USD',
      startDate: '',
      endDate: '',
    });
    setIsFormOpen(true);
  };

  const openEditForm = (project: any) => {
    setEditingProject({ id: project.id, data: project });
    setFormData({
      name: project.name,
      description: project.description || '',
      codePrefix: project.codePrefix,
      currency: project.currency || 'USD',
      startDate: project.startDate ? project.startDate.split('T')[0] : '',
      endDate: project.endDate ? project.endDate.split('T')[0] : '',
      status: project.status,
    });
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingProject(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingProject) {
      updateProject.mutate({
        tenantId,
        projectId: editingProject.id,
        name: formData.name,
        description: formData.description || undefined,
        status: formData.status as any,
        currency: formData.currency,
        startDate: formData.startDate || null,
        endDate: formData.endDate || null,
      });
    } else {
      createProject.mutate({
        tenantId,
        name: formData.name,
        description: formData.description || undefined,
        codePrefix: formData.codePrefix,
        currency: formData.currency,
        startDate: formData.startDate || undefined,
        endDate: formData.endDate || undefined,
      });
    }
  };

  const handleDelete = (projectId: string) => {
    if (confirm('Are you sure you want to delete this project? This action cannot be undone.')) {
      deleteProject.mutate({ tenantId, projectId });
    }
  };

  return (
    <div className="page-padding">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 text-muted-foreground text-sm mb-2">
            <Link href="/superadmin/masterdata" className="hover:text-primary">
              Master Data
            </Link>
            <ChevronLeft className="h-4 w-4 rotate-180" />
            <Link
              href="/superadmin/masterdata/modules/project-management"
              className="hover:text-primary"
            >
              Projects
            </Link>
            <ChevronLeft className="h-4 w-4 rotate-180" />
            <span>{tenant?.name || 'Tenant'}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
            <FolderKanban className="h-5 w-5 sm:h-7 sm:w-7" />
            {tenant?.name || 'Tenant'} - Projects
            <span className="text-sm font-normal text-muted-foreground ml-2">({total} total)</span>
          </h1>
          {tenant && (
            <p className="text-muted-foreground mt-1 flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              {tenant.slug}
            </p>
          )}
        </div>
        <button
          onClick={openCreateForm}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by name, code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-md bg-background"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={(e) => {
              setIncludeArchived(e.target.checked);
              setPage(1);
            }}
            className="rounded"
          />
          Show archived
        </label>
        <select
          value={pageSize}
          onChange={(e) => {
            setPageSize(Number(e.target.value));
            setPage(1);
          }}
          className="px-3 py-2 border rounded-md bg-background text-sm"
        >
          {PAGE_SIZE_OPTIONS.map((size) => (
            <option key={size} value={size}>
              {size} per page
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-card border rounded-lg mb-4">
        <div className="table-responsive">
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium">Name</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Code</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Status</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Created</th>
                <th className="px-4 py-3 text-right text-sm font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                  </td>
                </tr>
              ) : !projects.length ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                    <FolderKanban className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No projects found</p>
                  </td>
                </tr>
              ) : (
                projects.map((project: any) => (
                  <tr key={project.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-full bg-purple-100 dark:bg-purple-900/30">
                          <FolderKanban className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                        </div>
                        <div>
                          <div className="font-medium">{project.name}</div>
                          {project.description && (
                            <div className="text-xs text-muted-foreground truncate max-w-[200px]">
                              {project.description}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm font-mono">{project.codePrefix || '-'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs ${
                          project.status === 'active'
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                            : 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400'
                        }`}
                      >
                        {project.status === 'active' ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <XCircle className="h-3 w-3" />
                        )}
                        {project.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {new Date(project.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/superadmin/masterdata/modules/project-management/${tenantId}/${project.id}`}
                          className="p-1.5 hover:bg-accent rounded-md"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <button
                          onClick={() => openEditForm(project)}
                          className="p-1.5 hover:bg-accent rounded-md"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(project.id)}
                          className="p-1.5 hover:bg-destructive/10 text-destructive rounded-md"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of {total}
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage(1)}
              disabled={page === 1}
              className="p-2 rounded hover:bg-accent disabled:opacity-50"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => setPage(page - 1)}
              disabled={page === 1}
              className="p-2 rounded hover:bg-accent disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-3 py-1 text-sm">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage(page + 1)}
              disabled={page === totalPages}
              className="p-2 rounded hover:bg-accent disabled:opacity-50"
            >
              <ChevronRightIcon className="h-4 w-4" />
            </button>
            <button
              onClick={() => setPage(totalPages)}
              disabled={page === totalPages}
              className="p-2 rounded hover:bg-accent disabled:opacity-50"
            >
              <ChevronsRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Create/Edit Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-background border rounded-lg shadow-lg w-full max-w-md p-6">
            <h2 className="text-lg font-semibold mb-4">
              {editingProject ? 'Edit Project' : 'Create New Project'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Code Prefix *</label>
                <input
                  type="text"
                  value={formData.codePrefix}
                  onChange={(e) =>
                    setFormData({ ...formData, codePrefix: e.target.value.toUpperCase() })
                  }
                  className="w-full px-3 py-2 border rounded-md bg-background font-mono"
                  maxLength={10}
                  placeholder="PRJ"
                  required
                  disabled={!!editingProject}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Start Date</label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md bg-background"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">End Date</label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md bg-background"
                  />
                </div>
              </div>
              {editingProject && (
                <div>
                  <label className="block text-sm font-medium mb-1">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md bg-background"
                  >
                    <option value="active">Active</option>
                    <option value="on_hold">On Hold</option>
                    <option value="completed">Completed</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={closeForm}
                  className="px-4 py-2 border rounded-md hover:bg-accent"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createProject.isPending || updateProject.isPending}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
                >
                  {(createProject.isPending || updateProject.isPending) && (
                    <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                  )}
                  {editingProject ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
