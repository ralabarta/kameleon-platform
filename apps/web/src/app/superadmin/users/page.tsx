/**
 * SuperAdmin - Global Users Management
 *
 * Allows SuperAdmin to view and manage all users across all tenants.
 * Features:
 * - List all users with pagination and search
 * - View user details
 * - Edit user (name, email, SuperAdmin status)
 * - Activate/Deactivate users
 * - Manage tenant memberships and roles
 */

'use client';

import { useState } from 'react';
import { 
  Users as UsersIcon, 
  Search, 
  RefreshCw, 
  Shield, 
  Building2, 
  Mail, 
  Calendar, 
  ChevronLeft, 
  ChevronRight,
  MoreVertical,
  Eye,
  Edit,
  UserMinus,
  UserCheck,
  UserPlus,
  Filter,
  X,
  Trash2
} from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { UserDetailsDialog } from '@/components/superadmin/user-details-dialog';
import { UserDialog } from '@/components/superadmin/user-dialog';
import { UserMembershipDialog } from '@/components/superadmin/user-membership-dialog';
import { SuperAdminInviteDialog } from '@/components/superadmin/superadmin-invite-dialog';

interface UserData {
  id: string;
  name: string;
  email: string;
  isSuperAdmin: boolean;
  mfaEnabled: boolean;
  membershipCount: number;
  createdAt: string | Date;
}

export default function SuperAdminUsersPage() {
  const t = useTranslations('superadmin');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Filter states
  const [showFilters, setShowFilters] = useState(false);
  const [filterSuperAdmin, setFilterSuperAdmin] = useState<boolean | undefined>(undefined);
  const [filterMfa, setFilterMfa] = useState<boolean | undefined>(undefined);
  const [filterMemberships, setFilterMemberships] = useState<boolean | undefined>(undefined);
  const [filterTenantId, setFilterTenantId] = useState<string | undefined>(undefined);
  
  // Dialog states
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isMembershipOpen, setIsMembershipOpen] = useState(false);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  
  // Menu state
  const [actionMenuId, setActionMenuId] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ top: number; right: number; openUpward: boolean }>({ top: 0, right: 0, openUpward: false });

  // Get tenants for filter dropdown
  const { data: tenantsData } = trpc.superadmin.getTenants.useQuery({ includeInactive: false });
  const tenants = tenantsData?.tenants || [];

  // Query all users with filters
  const { data: usersData, isLoading, refetch } = trpc.superadmin.listAllUsers.useQuery({
    page,
    pageSize,
    search: searchQuery || undefined,
    isSuperAdmin: filterSuperAdmin,
    hasMfa: filterMfa,
    hasMemberships: filterMemberships,
    tenantId: filterTenantId,
  });

  // Get user details for membership dialog
  const { data: userDetails } = trpc.superadmin.getUserDetails.useQuery(
    { userId: selectedUserId ?? '' },
    { enabled: !!selectedUserId && isMembershipOpen }
  );

  const setUserStatus = trpc.superadmin.setUserStatus.useMutation({
    onSuccess: (_, variables) => {
      toast.success(variables.status === 'active' ? t('users.toast.activated') : t('users.toast.deactivated'));
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const deleteUserMutation = trpc.superadmin.deleteUser.useMutation({
    onSuccess: () => {
      toast.success(t('users.toast.deleted'));
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString();
  };

  const totalPages = usersData ? Math.ceil(usersData.total / pageSize) : 0;

  const handleView = (user: UserData) => {
    setSelectedUserId(user.id);
    setSelectedUser(user);
    setIsDetailsOpen(true);
    setActionMenuId(null);
  };

  const handleEdit = (user: UserData) => {
    setSelectedUser(user);
    setIsEditOpen(true);
    setActionMenuId(null);
  };

  const handleManageMemberships = (user: UserData) => {
    setSelectedUserId(user.id);
    setSelectedUser(user);
    setIsMembershipOpen(true);
    setActionMenuId(null);
  };

  const handleToggleStatus = (user: UserData) => {
    const newStatus = user.membershipCount > 0 ? 'suspended' : 'active';
    setUserStatus.mutate({ userId: user.id, status: newStatus as 'active' | 'suspended' });
    setActionMenuId(null);
  };

  const handleDelete = (user: UserData) => {
    if (confirm(t('users.confirm.deleteMessage'))) {
      deleteUserMutation.mutate({ userId: user.id });
    }
    setActionMenuId(null);
  };

  const handleEditFromDetails = () => {
    if (selectedUser) {
      setIsDetailsOpen(false);
      setIsEditOpen(true);
    }
  };

  const handleMembershipsFromDetails = () => {
    if (selectedUser) {
      setIsDetailsOpen(false);
      setIsMembershipOpen(true);
    }
  };

  const handleSuccess = () => {
    refetch();
  };

  return (
    <div className="page-padding">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <UsersIcon className="h-6 w-6 sm:h-8 sm:w-8 text-primary flex-shrink-0" />
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">{t('users.title')}</h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              {t('users.description')}
            </p>
          </div>
        </div>

        {/* Action buttons - Invite, Refresh and Filter */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsInviteOpen(true)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 text-sm"
          >
            <UserPlus className="h-4 w-4" />
            <span>{t('users.invite.button')}</span>
          </button>
          <div className="flex items-center gap-1 border rounded-lg p-1">
          <button
            onClick={() => refetch()}
            className="p-2 hover:bg-accent rounded-md"
            title={t('users.refresh')}
          >
            <RefreshCw className={`h-5 w-5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`p-2 hover:bg-accent rounded-md relative ${showFilters ? 'bg-accent' : ''}`}
            title={t('users.filters.title')}
          >
            <Filter className="h-5 w-5" />
            {/* Active filter indicator */}
            {(filterSuperAdmin !== undefined || filterMfa !== undefined || filterMemberships !== undefined || filterTenantId) && (
              <span className="absolute -top-1 -right-1 h-3 w-3 bg-primary rounded-full" />
            )}
          </button>
          </div>
        </div>
      </div>

      {/* Collapsible Filter Panel */}
      {showFilters && (
        <div className="bg-card border rounded-lg p-4 mb-6 space-y-4 animate-in slide-in-from-top-2 duration-200">
          {/* Search Row */}
          <div className="flex items-center gap-2">
            <Search className="h-5 w-5 text-muted-foreground" />
            <input
              type="text"
              placeholder={t('users.search')}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="flex-1 px-3 py-2 border rounded-md bg-background"
            />
          </div>

          {/* Filters Row */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 sm:gap-3">
            <span className="text-sm font-medium text-muted-foreground">{t('users.filters.title')}:</span>

            {/* SuperAdmin Filter */}
            <select
              value={filterSuperAdmin === undefined ? '' : filterSuperAdmin.toString()}
              onChange={(e) => {
                const val = e.target.value;
                setFilterSuperAdmin(val === '' ? undefined : val === 'true');
                setPage(1);
              }}
              className="px-3 py-1.5 text-sm border rounded-md bg-background"
            >
              <option value="">{t('users.filters.all')}</option>
              <option value="true">{t('users.filters.superAdminOnly')}</option>
              <option value="false">{t('users.filters.regularUsersOnly')}</option>
            </select>

            {/* MFA Filter */}
            <select
              value={filterMfa === undefined ? '' : filterMfa.toString()}
              onChange={(e) => {
                const val = e.target.value;
                setFilterMfa(val === '' ? undefined : val === 'true');
                setPage(1);
              }}
              className="px-3 py-1.5 text-sm border rounded-md bg-background"
            >
              <option value="">{t('users.filters.all')}</option>
              <option value="true">{t('users.filters.mfaEnabled')}</option>
              <option value="false">{t('users.filters.mfaDisabled')}</option>
            </select>

            {/* Memberships Filter */}
            <select
              value={filterMemberships === undefined ? '' : filterMemberships.toString()}
              onChange={(e) => {
                const val = e.target.value;
                setFilterMemberships(val === '' ? undefined : val === 'true');
                setPage(1);
              }}
              className="px-3 py-1.5 text-sm border rounded-md bg-background"
            >
              <option value="">{t('users.filters.all')}</option>
              <option value="true">{t('users.filters.withMemberships')}</option>
              <option value="false">{t('users.filters.noMemberships')}</option>
            </select>

            {/* Tenant Filter */}
            <select
              value={filterTenantId || ''}
              onChange={(e) => {
                setFilterTenantId(e.target.value || undefined);
                setPage(1);
              }}
              className="px-3 py-1.5 text-sm border rounded-md bg-background"
            >
              <option value="">{t('users.filters.selectTenant')}</option>
              {tenants.map((tenant) => (
                <option key={tenant.id} value={tenant.id}>
                  {tenant.name}
                </option>
              ))}
            </select>

            {/* Clear Filters */}
            {(filterSuperAdmin !== undefined || filterMfa !== undefined || filterMemberships !== undefined || filterTenantId) && (
              <button
                onClick={() => {
                  setFilterSuperAdmin(undefined);
                  setFilterMfa(undefined);
                  setFilterMemberships(undefined);
                  setFilterTenantId(undefined);
                  setSearchQuery('');
                  setPage(1);
                }}
                className="flex items-center gap-1 px-3 py-1.5 text-sm text-destructive hover:bg-destructive/10 rounded-md"
              >
                <X className="h-4 w-4" />
                {t('users.filters.clearFilters')}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-card border rounded-lg">
        <div className="table-responsive">
        <table className="w-full min-w-[700px]">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium">{t('users.table.user')}</th>
              <th className="px-4 py-3 text-left text-sm font-medium">{t('users.table.memberships')}</th>
              <th className="px-4 py-3 text-left text-sm font-medium">{t('users.table.status')}</th>
              <th className="px-4 py-3 text-left text-sm font-medium">{t('users.table.created')}</th>
              <th className="px-4 py-3 text-left text-sm font-medium">{t('users.table.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2" />
                  Loading...
                </td>
              </tr>
            ) : usersData?.users.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  {t('users.noUsers')}
                </td>
              </tr>
            ) : (
              usersData?.users.map((user) => (
                <tr key={user.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{user.name}</span>
                        {user.isSuperAdmin && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200">
                            <Shield className="h-3 w-3 mr-1" />
                            SuperAdmin
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                        <Mail className="h-3 w-3" />
                        {user.email}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {user.membershipCount > 0 ? (
                      <div className="flex items-center gap-1 text-sm">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        <span>{user.membershipCount} tenant{user.membershipCount !== 1 ? 's' : ''}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">{t('users.details.noMemberships')}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {user.mfaEnabled ? (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                        {t('users.status.mfaEnabled')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200">
                        {t('users.status.mfaDisabled')}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDate(user.createdAt)}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="relative flex justify-end">
                      <button
                        onClick={(e) => {
                          const btn = e.currentTarget;
                          const rect = btn.getBoundingClientRect();
                          const menuHeight = 200;
                          const spaceBelow = window.innerHeight - rect.bottom;
                          const openUpward = spaceBelow < menuHeight;
                          
                          setMenuPosition({ 
                            top: openUpward ? rect.top - menuHeight : rect.bottom + 4, 
                            right: window.innerWidth - rect.right,
                            openUpward 
                          });
                          setActionMenuId(actionMenuId === user.id ? null : user.id);
                        }}
                        className="p-2 hover:bg-accent rounded-md"
                      >
                        <MoreVertical className="h-4 w-4" />
                      </button>

                      {actionMenuId === user.id && (
                        <>
                          <div
                            className="fixed inset-0 z-40"
                            onClick={() => setActionMenuId(null)}
                          />
                          <div 
                            className="fixed z-50 bg-card border rounded-md shadow-lg py-1 min-w-[180px] max-h-[calc(100vh-16px)] overflow-y-auto"
                            style={{ 
                              top: Math.max(8, menuPosition.top), 
                              right: menuPosition.right 
                            }}
                          >
                            <button
                              onClick={() => handleView(user)}
                              className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent"
                            >
                              <Eye className="h-4 w-4" />
                              {t('users.actions.view')}
                            </button>
                            <button
                              onClick={() => handleEdit(user)}
                              className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent"
                            >
                              <Edit className="h-4 w-4" />
                              {t('users.actions.edit')}
                            </button>
                            <hr className="my-1" />
                            <button
                              onClick={() => handleManageMemberships(user)}
                              className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent"
                            >
                              <UserPlus className="h-4 w-4" />
                              {t('users.actions.manageMemberships')}
                            </button>
                            <hr className="my-1" />
                            {user.membershipCount > 0 ? (
                              <button
                                onClick={() => handleToggleStatus(user)}
                                className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent text-orange-600 dark:text-orange-400"
                              >
                                <UserMinus className="h-4 w-4" />
                                {t('users.actions.deactivate')}
                              </button>
                            ) : (
                              <button
                                onClick={() => handleToggleStatus(user)}
                                className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent text-green-600 dark:text-green-400"
                              >
                                <UserCheck className="h-4 w-4" />
                                {t('users.actions.activate')}
                              </button>
                            )}
                            {!user.isSuperAdmin && (
                              <>
                                <hr className="my-1" />
                                <button
                                  onClick={() => handleDelete(user)}
                                  className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent text-destructive"
                                >
                                  <Trash2 className="h-4 w-4" />
                                  {t('users.actions.delete')}
                                </button>
                              </>
                            )}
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
        {usersData && usersData.total > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3 border-t bg-muted/30">
            <div className="text-xs sm:text-sm text-muted-foreground text-center sm:text-left">
              Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, usersData.total)} of {usersData.total} users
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

      {/* Dialogs */}
      <UserDetailsDialog
        userId={selectedUserId}
        isOpen={isDetailsOpen}
        onClose={() => {
          setIsDetailsOpen(false);
          setSelectedUserId(null);
          setSelectedUser(null);
        }}
        onEdit={handleEditFromDetails}
        onManageMemberships={handleMembershipsFromDetails}
      />

      <UserDialog
        user={selectedUser}
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false);
          setSelectedUser(null);
        }}
        onSuccess={handleSuccess}
      />

      <UserMembershipDialog
        userId={selectedUserId}
        userName={selectedUser?.name || ''}
        memberships={userDetails?.memberships || []}
        isOpen={isMembershipOpen}
        onClose={() => {
          setIsMembershipOpen(false);
          setSelectedUserId(null);
          setSelectedUser(null);
        }}
        onSuccess={handleSuccess}
      />

      <SuperAdminInviteDialog
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        onSuccess={handleSuccess}
      />
    </div>
  );
}
