/**
 * Tenant Details Dialog
 *
 * Modal to view all tenant details including:
 * - Basic info (name, slug, creation date)
 * - Status (active/deactivated/archived)
 * - Admin information (first admin user)
 * - Subscription and plan info
 * - MFA settings
 * - Enabled modules
 */

'use client';

import { useState } from 'react';
import {
  X,
  Building2,
  Users,
  Calendar,
  CreditCard,
  Shield,
  Boxes,
  Mail,
  AlertCircle,
  CheckCircle,
  Archive,
  User,
  Trash2,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';

interface Membership {
  id: string;
  role?: { name: string; id: string } | null;
  user?: { name: string; email: string; id: string } | null;
  status: 'invited' | 'active' | 'suspended' | 'inactive';
}

export interface TenantDetails {
  id: string;
  name: string;
  slug: string;
  status?: 'active' | 'deactivated' | 'archived';
  createdAt: string | Date;
  archivedAt?: string | Date | null;
  mfaRequired?: boolean;
  mfaEnforced?: boolean;
  subscription?: {
    planKey?: string;
    planId?: string;
    plan?: { id: string; name: string } | null;
  } | null;
  memberships?: Membership[];
  tenantModules?: Array<{ moduleKey: string; enabled: boolean }>;
  _count?: { memberships: number };
}

interface TenantDetailsDialogProps {
  tenant: TenantDetails | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (tenantData: TenantDetails) => void;
}

const statusConfig: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  active: {
    icon: CheckCircle,
    color: 'text-green-600 dark:text-green-400',
    bg: 'bg-green-100 dark:bg-green-900/30',
  },
  deactivated: {
    icon: AlertCircle,
    color: 'text-orange-600 dark:text-orange-400',
    bg: 'bg-orange-100 dark:bg-orange-900/30',
  },
  archived: {
    icon: Archive,
    color: 'text-gray-600 dark:text-gray-400',
    bg: 'bg-gray-100 dark:bg-gray-900/30',
  },
};

export function TenantDetailsDialog({ tenant, isOpen, onClose, onEdit }: TenantDetailsDialogProps) {
  const t = useTranslations('superadmin');

  const [confirmDelete, setConfirmDelete] = useState<{
    userId: string;
    tenantId: string;
    userName: string;
    status: 'invited' | 'active' | 'suspended' | 'inactive';
  } | null>(null);

  // Fetch additional tenant details - this is the source of truth for complete data
  const {
    data: tenantDetails,
    isLoading,
    refetch,
  } = trpc.superadmin.getTenantDetails.useQuery(
    { tenantId: tenant?.id ?? '' },
    { enabled: isOpen && !!tenant?.id }
  );

  const deleteMembership = trpc.superadmin.deleteMembership.useMutation({
    onSuccess: () => {
      toast.success(t('tenants.toast.membershipDeleted'));
      setConfirmDelete(null);
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  if (!isOpen || !tenant) return null;

  // Use API data when available, fallback to prop data
  const details = (
    tenantDetails
      ? {
          ...tenant,
          ...tenantDetails,
        }
      : tenant
  ) as TenantDetails;

  const status = details.status || 'active';
  const StatusIcon = statusConfig[status]?.icon || CheckCircle;

  // Get admin user - try 'Admin' role first, then any system role, then first user
  const memberships = details.memberships || [];
  let adminMembership = memberships.find((m) => m.role?.name === 'Admin');
  if (!adminMembership) {
    // Fallback: any user with a role
    adminMembership = memberships.find((m) => m.role && m.user);
  }
  if (!adminMembership && memberships.length > 0) {
    // Final fallback: first membership
    adminMembership = memberships[0];
  }
  const adminUser = adminMembership?.user;

  const handleEdit = () => {
    // Pass the full tenant details to the edit dialog
    // Note: We don't call onClose() here because handleEditFromDetails in parent
    // will set the new tenant and close this dialog itself
    onEdit(details);
  };

  const handleDeleteMembership = async () => {
    if (!confirmDelete) return;

    await deleteMembership.mutateAsync({
      userId: confirmDelete.userId,
      tenantId: confirmDelete.tenantId,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Dialog */}
      <div className="relative bg-card border rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 bg-primary/10 rounded-full flex items-center justify-center">
              <Building2 className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">{details.name}</h2>
              <code className="text-sm text-muted-foreground">{details.slug}</code>
            </div>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-accent rounded-md">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto flex-1">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Basic Info Section */}
              <section>
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  {t('tenants.details.basicInfo')}
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <Building2 className="h-4 w-4" />
                      {t('tenants.details.tenantName')}
                    </div>
                    <p className="font-medium">{details.name}</p>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <Calendar className="h-4 w-4" />
                      {t('tenants.details.createdAt')}
                    </div>
                    <p className="font-medium">
                      {new Date(details.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </section>

              {/* Admin Info Section */}
              <section>
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  {t('tenants.details.adminInfo')}
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <User className="h-4 w-4" />
                      {t('tenants.details.adminName')}
                    </div>
                    <p className="font-medium">{adminUser?.name || t('tenants.details.noAdmin')}</p>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <Mail className="h-4 w-4" />
                      {t('tenants.details.adminEmail')}
                    </div>
                    <p className="font-medium">{adminUser?.email || '-'}</p>
                  </div>
                </div>
              </section>

              {/* Status Section */}
              <section>
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  {t('tenants.details.status')}
                </h3>
                <div
                  className={`flex items-center gap-3 p-3 rounded-lg ${statusConfig[status]?.bg || 'bg-muted/30'}`}
                >
                  <StatusIcon className={`h-5 w-5 ${statusConfig[status]?.color || ''}`} />
                  <div>
                    <p className={`font-medium capitalize ${statusConfig[status]?.color || ''}`}>
                      {t(`tenants.status.${status}`)}
                    </p>
                    {status === 'archived' && details.archivedAt && (
                      <p className="text-xs text-muted-foreground">
                        {t('tenants.details.archivedOn')}{' '}
                        {new Date(details.archivedAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* Subscription Section */}
              <section>
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  {t('tenants.details.subscription')}
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <CreditCard className="h-4 w-4" />
                      {t('tenants.details.plan')}
                    </div>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-primary/10 text-primary capitalize">
                      {details.subscription?.plan?.name ||
                        details.subscription?.planKey ||
                        t('tenants.details.noPlan')}
                    </span>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <Users className="h-4 w-4" />
                      {t('tenants.details.members')}
                    </div>
                    <p className="font-medium">
                      {details._count?.memberships || memberships.length || 0}{' '}
                      {t('tenants.details.users')}
                    </p>
                  </div>
                </div>
              </section>

              {/* Security Section */}
              <section>
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  {t('tenants.details.security')}
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <Shield className="h-4 w-4" />
                      {t('tenants.details.mfaRequired')}
                    </div>
                    <p
                      className={`font-medium ${details.mfaRequired ? 'text-green-600' : 'text-muted-foreground'}`}
                    >
                      {details.mfaRequired ? '✓ ' + t('yes') : t('no')}
                    </p>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <Shield className="h-4 w-4" />
                      {t('tenants.details.mfaEnforced')}
                    </div>
                    <p
                      className={`font-medium ${details.mfaEnforced ? 'text-green-600' : 'text-muted-foreground'}`}
                    >
                      {details.mfaEnforced ? '✓ ' + t('yes') : t('no')}
                    </p>
                  </div>
                </div>
              </section>

              {/* Enabled Modules Section */}
              {details.tenantModules && details.tenantModules.length > 0 && (
                <section>
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                    {t('tenants.details.enabledModules')}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {details.tenantModules
                      .filter((m) => m.enabled)
                      .map((module) => (
                        <span
                          key={module.moduleKey}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                        >
                          <Boxes className="h-3 w-3" />
                          {module.moduleKey}
                        </span>
                      ))}
                  </div>
                </section>
              )}

              {/* Members & Invitations Section */}
              {memberships && memberships.length > 0 && (
                <section>
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                    {t('tenants.details.membersAndInvitations')}
                  </h3>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {memberships.map((membership) => (
                      <MembershipRow
                        key={membership.id}
                        membership={membership}
                        onDelete={() => {
                          if (membership.user?.id) {
                            setConfirmDelete({
                              userId: membership.user.id,
                              tenantId: details.id,
                              userName: membership.user.name || 'Unknown',
                              status: membership.status,
                            });
                          }
                        }}
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 p-4 border-t flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium border rounded-md hover:bg-accent"
          >
            {t('tenants.dialog.close')}
          </button>
          <button
            type="button"
            onClick={handleEdit}
            className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
          >
            {t('tenants.dialog.edit')}
          </button>
        </div>
      </div>

      {/* Confirm Delete Dialog */}
      {confirmDelete && (
        <div className="fixed inset-0 z-60 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setConfirmDelete(null)} />
          <div className="relative bg-card border rounded-lg shadow-xl p-6 max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-2 text-red-600">
              {t('tenants.details.confirmDeleteMembership')}
            </h3>
            <p className="text-muted-foreground mb-4">
              {confirmDelete.status === 'invited'
                ? t('tenants.details.confirmDeleteInvitation', { user: confirmDelete.userName })
                : t('tenants.details.confirmDeleteActive', { user: confirmDelete.userName })}
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 text-sm border rounded-md hover:bg-accent"
              >
                {t('tenants.dialog.cancel')}
              </button>
              <button
                onClick={handleDeleteMembership}
                disabled={deleteMembership.isPending}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
              >
                {t('tenants.details.deleteButton')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Sub-component for membership row
function MembershipRow({ membership, onDelete }: { membership: Membership; onDelete: () => void }) {
  const t = useTranslations('superadmin');

  const statusConfig = {
    invited: {
      bg: 'bg-yellow-100 dark:bg-yellow-900/30',
      text: 'text-yellow-700 dark:text-yellow-400',
      label: 'Invited',
    },
    active: {
      bg: 'bg-green-100 dark:bg-green-900/30',
      text: 'text-green-700 dark:text-green-400',
      label: 'Active',
    },
    suspended: {
      bg: 'bg-gray-100 dark:bg-gray-900/30',
      text: 'text-gray-700 dark:text-gray-400',
      label: 'Suspended',
    },
    inactive: {
      bg: 'bg-gray-100 dark:bg-gray-900/30',
      text: 'text-gray-700 dark:text-gray-400',
      label: 'Inactive',
    },
  };

  const status = statusConfig[membership.status];

  return (
    <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
      <div className="flex items-center gap-3 flex-1">
        <User className="h-5 w-5 text-muted-foreground" />
        <div className="flex-1">
          <p className="font-medium">{membership.user?.name || 'Unknown'}</p>
          <p className="text-xs text-muted-foreground">{membership.user?.email}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs px-2 py-1 rounded bg-primary/10 text-primary">
            {membership.role?.name || 'No role'}
          </span>
          <span className={`text-xs px-2 py-1 rounded ${status.bg} ${status.text}`}>
            {status.label}
          </span>
        </div>
      </div>
      <button
        onClick={onDelete}
        className="p-1.5 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-md ml-2"
        title={t('tenants.details.deleteMembership')}
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}
