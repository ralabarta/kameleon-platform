/**
 * Tenants List Component
 *
 * Displays a table of all tenants with:
 * - Collapsible filter panel (search, status, plan)
 * - Proper pagination
 * - Actions menu with smart positioning
 */

'use client';

import { useState } from 'react';
import {
  Building2,
  Users,
  Calendar,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  Power,
  Archive,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

interface TenantsListProps {
  onEdit: (tenant: TenantData) => void;
  onView: (tenant: TenantData) => void;
  showFilters?: boolean;
  onToggleFilters?: () => void;
}

interface TenantData {
  id: string;
  name: string;
  slug: string;
  status?: 'active' | 'deactivated' | 'archived';
  createdAt: string | Date;
  subscription?: {
    plan?: { id: string; name: string } | null;
  } | null;
  _count?: { memberships: number };
}

// Status badge colors
const statusColors: Record<string, string> = {
  active: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  deactivated: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  archived: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400',
};

export function TenantsList({
  onEdit,
  onView,
  showFilters: _showFiltersExternal,
  onToggleFilters: _onToggleFilters,
}: TenantsListProps) {
  const t = useTranslations('superadmin');

  // Pagination state
  const [page, setPage] = useState(1);
  const [pageSize] = useState(25);

  // Filter state
  const [showFiltersInternal, setShowFiltersInternal] = useState(false);
  const showFilters = _showFiltersExternal ?? showFiltersInternal;
  void _onToggleFilters; // Reserved for external toggle control
  void setShowFiltersInternal; // Reserved for internal toggle
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<
    'active' | 'deactivated' | 'archived' | undefined
  >(undefined);
  const [filterPlanId, setFilterPlanId] = useState<string | undefined>(undefined);

  // Menu state
  const [actionMenuId, setActionMenuId] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<{
    top: number;
    right: number;
    openUpward: boolean;
  }>({ top: 0, right: 0, openUpward: false });
  const [confirmAction, setConfirmAction] = useState<{
    tenantId: string;
    tenantName: string;
    action: 'delete' | 'deactivate' | 'archive' | 'activate' | 'unarchive';
  } | null>(null);

  // Get plans for filter dropdown
  const { data: plans = [] } = trpc.superadmin.getSubscriptionPlans.useQuery();

  // Query tenants with filters
  const { data, isLoading, refetch } = trpc.superadmin.getTenants.useQuery({
    page,
    pageSize,
    search: searchQuery || undefined,
    status: filterStatus,
    planId: filterPlanId,
    includeInactive: filterStatus !== undefined,
  });

  const deleteTenant = trpc.superadmin.deleteTenant.useMutation({
    onSuccess: () => {
      toast.success(t('tenants.actions.deleted'));
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const setTenantStatus = trpc.superadmin.setTenantStatus.useMutation({
    onSuccess: () => {
      toast.success(t('tenants.actions.statusChanged'));
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const tenants = data?.tenants || [];
  const totalPages = data?.pagination?.totalPages || 0;
  const total = data?.pagination?.total || 0;

  const handleAction = async (
    tenantId: string,
    tenantName: string,
    action: 'delete' | 'deactivate' | 'archive' | 'activate' | 'unarchive'
  ) => {
    setConfirmAction({ tenantId, tenantName, action });
    setActionMenuId(null);
  };

  const confirmAndExecute = async () => {
    if (!confirmAction) return;

    if (confirmAction.action === 'delete') {
      await deleteTenant.mutateAsync({ tenantId: confirmAction.tenantId });
    } else if (confirmAction.action === 'activate') {
      await setTenantStatus.mutateAsync({ tenantId: confirmAction.tenantId, status: 'active' });
    } else if (confirmAction.action === 'deactivate') {
      await setTenantStatus.mutateAsync({
        tenantId: confirmAction.tenantId,
        status: 'deactivated',
      });
    } else if (confirmAction.action === 'archive') {
      await setTenantStatus.mutateAsync({ tenantId: confirmAction.tenantId, status: 'archived' });
    } else if (confirmAction.action === 'unarchive') {
      await setTenantStatus.mutateAsync({ tenantId: confirmAction.tenantId, status: 'active' });
    }

    setConfirmAction(null);
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString();
  };

  const hasActiveFilters = searchQuery || filterStatus || filterPlanId;

  const clearFilters = () => {
    setSearchQuery('');
    setFilterStatus(undefined);
    setFilterPlanId(undefined);
    setPage(1);
  };

  return (
    <div className="space-y-4">
      {/* Collapsible Filter Panel */}
      {showFilters && (
        <div className="bg-card border rounded-lg p-4 space-y-4 animate-in slide-in-from-top-2 duration-200">
          {/* Search Row */}
          <div className="flex items-center gap-2">
            <Search className="h-5 w-5 text-muted-foreground flex-shrink-0" />
            <input
              type="text"
              placeholder={t('tenants.search')}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="flex-1 px-3 py-2 border rounded-md bg-background text-base"
            />
          </div>

          {/* Filters Row */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 sm:gap-3">
            <span className="text-sm font-medium text-muted-foreground">
              {t('tenants.filters.title')}:
            </span>

            {/* Status Filter */}
            <select
              value={filterStatus || ''}
              onChange={(e) => {
                const val = e.target.value as 'active' | 'deactivated' | 'archived' | '';
                setFilterStatus(val || undefined);
                setPage(1);
              }}
              className="px-3 py-1.5 text-sm border rounded-md bg-background"
            >
              <option value="">{t('tenants.filters.all')}</option>
              <option value="active">{t('tenants.filters.active')}</option>
              <option value="deactivated">{t('tenants.filters.deactivated')}</option>
              <option value="archived">{t('tenants.filters.archived')}</option>
            </select>

            {/* Plan Filter */}
            <select
              value={filterPlanId || ''}
              onChange={(e) => {
                setFilterPlanId(e.target.value || undefined);
                setPage(1);
              }}
              className="px-3 py-1.5 text-sm border rounded-md bg-background"
            >
              <option value="">{t('tenants.filters.allPlans')}</option>
              {plans.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.name}
                </option>
              ))}
            </select>

            {/* Clear Filters */}
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="flex items-center gap-1 px-3 py-1.5 text-sm text-destructive hover:bg-destructive/10 rounded-md"
              >
                <X className="h-4 w-4" />
                {t('tenants.filters.clearFilters')}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Tenants Table */}
      <div className="bg-card border rounded-lg">
        <div className="table-responsive">
          <table className="w-full min-w-[700px]">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium">
                  {t('tenants.table.name')}
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium">
                  {t('tenants.table.plan')}
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium">
                  {t('tenants.table.status')}
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium">
                  {t('tenants.table.members')}
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium">
                  {t('tenants.table.createdAt')}
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium">
                  {t('tenants.table.actions')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2" />
                    Loading...
                  </td>
                </tr>
              ) : tenants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                    <Building2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p className="font-medium">{t('tenants.empty')}</p>
                    <p className="text-sm">{t('tenants.createFirst')}</p>
                  </td>
                </tr>
              ) : (
                tenants.map((tenant) => (
                  <tr key={tenant.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Building2 className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">{tenant.name}</p>
                          <p className="text-xs text-muted-foreground">{tenant.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary">
                        {tenant.subscription?.plan?.name || 'No plan'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${statusColors[tenant.status || 'active']}`}
                      >
                        {t(`tenants.status.${tenant.status || 'active'}`)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Users className="h-4 w-4" />
                        {tenant._count?.memberships || 0}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDate(tenant.createdAt)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="relative flex justify-end">
                        <button
                          onClick={(e) => {
                            const btn = e.currentTarget;
                            const rect = btn.getBoundingClientRect();
                            const menuHeight = 220;
                            const spaceBelow = window.innerHeight - rect.bottom;
                            const openUpward = spaceBelow < menuHeight;

                            setMenuPosition({
                              top: openUpward ? rect.top - menuHeight : rect.bottom + 4,
                              right: window.innerWidth - rect.right,
                              openUpward,
                            });
                            setActionMenuId(actionMenuId === tenant.id ? null : tenant.id);
                          }}
                          className="p-2 hover:bg-accent rounded-md"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>

                        {actionMenuId === tenant.id && (
                          <>
                            <div
                              className="fixed inset-0 z-40"
                              onClick={() => setActionMenuId(null)}
                            />
                            <div
                              className="fixed z-50 bg-card border rounded-md shadow-lg py-1 min-w-[160px] max-h-[calc(100vh-16px)] overflow-y-auto"
                              style={{
                                top: Math.max(8, menuPosition.top),
                                right: menuPosition.right,
                              }}
                            >
                              <button
                                onClick={() => {
                                  onView(tenant);
                                  setActionMenuId(null);
                                }}
                                className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent"
                              >
                                <Eye className="h-4 w-4" />
                                {t('tenants.actions.view')}
                              </button>
                              <button
                                onClick={() => {
                                  onEdit(tenant);
                                  setActionMenuId(null);
                                }}
                                className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent"
                              >
                                <Edit className="h-4 w-4" />
                                {t('tenants.actions.edit')}
                              </button>
                              <hr className="my-1" />

                              {/* Status actions based on current status */}
                              {tenant.status === 'active' && (
                                <button
                                  onClick={() => handleAction(tenant.id, tenant.name, 'deactivate')}
                                  className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent text-orange-600 dark:text-orange-400"
                                >
                                  <Power className="h-4 w-4" />
                                  {t('tenants.actions.deactivate')}
                                </button>
                              )}
                              {tenant.status === 'deactivated' && (
                                <>
                                  <button
                                    onClick={() => handleAction(tenant.id, tenant.name, 'activate')}
                                    className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent text-green-600 dark:text-green-400"
                                  >
                                    <CheckCircle className="h-4 w-4" />
                                    {t('tenants.actions.activate')}
                                  </button>
                                  <button
                                    onClick={() => handleAction(tenant.id, tenant.name, 'archive')}
                                    className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent"
                                  >
                                    <Archive className="h-4 w-4" />
                                    {t('tenants.actions.archive')}
                                  </button>
                                </>
                              )}
                              {tenant.status === 'archived' && (
                                <button
                                  onClick={() => handleAction(tenant.id, tenant.name, 'unarchive')}
                                  className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent text-green-600 dark:text-green-400"
                                >
                                  <CheckCircle className="h-4 w-4" />
                                  {t('tenants.actions.unarchive')}
                                </button>
                              )}

                              <hr className="my-1" />
                              <button
                                onClick={() => handleAction(tenant.id, tenant.name, 'delete')}
                                className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent text-red-600 dark:text-red-400"
                              >
                                <Trash2 className="h-4 w-4" />
                                {t('tenants.actions.delete')}
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {total > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3 border-t bg-muted/30">
            <div className="text-xs sm:text-sm text-muted-foreground text-center sm:text-left">
              Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of {total}{' '}
              tenants
            </div>
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                className="p-2 hover:bg-accent rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-sm">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page >= totalPages}
                className="p-2 hover:bg-accent rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Confirmation Dialog */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setConfirmAction(null)} />
          <div className="relative bg-card border rounded-lg shadow-xl p-6 max-w-md mx-4">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="h-6 w-6 text-amber-500" />
              <h3 className="text-lg font-semibold">
                {t(`tenants.confirm.${confirmAction.action}Title`)}
              </h3>
            </div>
            <p className="text-muted-foreground mb-6">
              {t(`tenants.confirm.${confirmAction.action}Message`, {
                name: confirmAction.tenantName,
              })}
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 text-sm border rounded-md hover:bg-accent"
              >
                {t('tenants.confirm.cancel')}
              </button>
              <button
                onClick={confirmAndExecute}
                disabled={deleteTenant.isPending || setTenantStatus.isPending}
                className={`px-4 py-2 text-sm rounded-md text-white ${
                  confirmAction.action === 'delete'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-primary hover:bg-primary/90'
                } disabled:opacity-50`}
              >
                {t('tenants.confirm.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
