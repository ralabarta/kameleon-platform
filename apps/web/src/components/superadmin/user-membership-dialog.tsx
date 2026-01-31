/**
 * User Membership Dialog
 *
 * Dialog for managing user's tenant memberships.
 * Features:
 * - View current memberships
 * - Add to tenant with role
 * - Remove from tenant
 * - Change role in tenant
 */

'use client';

import { useState } from 'react';
import { X, Building2, Plus, Trash2, UserPlus, Ban } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

interface Membership {
  id: string;
  tenant: {
    id: string;
    name: string;
    slug: string;
  };
  role: {
    id: string;
    name: string;
  } | null;
  status: 'invited' | 'active' | 'suspended' | 'inactive';
}

interface UserMembershipDialogProps {
  userId: string | null;
  userName: string;
  memberships: Membership[];
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function UserMembershipDialog({ 
  userId, 
  userName,
  memberships,
  isOpen, 
  onClose, 
  onSuccess 
}: UserMembershipDialogProps) {
  const t = useTranslations('superadmin');

  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedTenantId, setSelectedTenantId] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [confirmRemove, setConfirmRemove] = useState<{ tenantId: string; tenantName: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    tenantId: string;
    tenantName: string;
    status: 'invited' | 'active' | 'suspended' | 'inactive';
  } | null>(null);

  // Get list of tenants for dropdown
  const { data: tenantsData } = trpc.superadmin.getTenants.useQuery({ includeInactive: false });
  const tenants = tenantsData?.tenants || [];

  // Get roles for selected tenant
  const { data: roles } = trpc.superadmin.getTenantRoles.useQuery(
    { tenantId: selectedTenantId },
    { enabled: !!selectedTenantId }
  );

  const assignToTenant = trpc.superadmin.assignUserToTenant.useMutation({
    onSuccess: () => {
      toast.success(t('users.toast.membershipAdded'));
      setShowAddForm(false);
      setSelectedTenantId('');
      setSelectedRoleId('');
      onSuccess();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const removeFromTenant = trpc.superadmin.removeUserFromTenant.useMutation({
    onSuccess: () => {
      toast.success(t('users.toast.membershipRemoved'));
      setConfirmRemove(null);
      onSuccess();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const deleteMembership = trpc.superadmin.deleteMembership.useMutation({
    onSuccess: () => {
      toast.success(t('users.toast.membershipDeleted'));
      setConfirmDelete(null);
      onSuccess();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const updateRole = trpc.superadmin.updateUserRole.useMutation({
    onSuccess: () => {
      toast.success(t('users.toast.roleUpdated'));
      onSuccess();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const handleAddMembership = async () => {
    if (!userId || !selectedTenantId || !selectedRoleId) return;

    await assignToTenant.mutateAsync({
      userId,
      tenantId: selectedTenantId,
      roleId: selectedRoleId,
    });
  };

  const handleRemoveMembership = async () => {
    if (!userId || !confirmRemove) return;

    await removeFromTenant.mutateAsync({
      userId,
      tenantId: confirmRemove.tenantId,
    });
  };

  const handleDeleteMembership = async () => {
    if (!userId || !confirmDelete) return;

    await deleteMembership.mutateAsync({
      userId,
      tenantId: confirmDelete.tenantId,
    });
  };

  const handleRoleChange = async (tenantId: string, newRoleId: string) => {
    if (!userId) return;

    await updateRole.mutateAsync({
      userId,
      tenantId,
      roleId: newRoleId,
    });
  };

  // Filter out tenants user is already a member of
  const availableTenants = tenants.filter(
    (t) => !memberships.some((m) => m.tenant.id === t.id)
  );

  if (!isOpen || !userId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Dialog */}
      <div className="relative bg-card border rounded-lg shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b flex-shrink-0">
          <div>
            <h2 className="text-lg font-semibold">{t('users.membership.title')}</h2>
            <p className="text-sm text-muted-foreground">{userName}</p>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-accent rounded-md">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto flex-1 space-y-4">
          {/* Add Membership Form */}
          {showAddForm ? (
            <div className="p-4 border rounded-lg bg-muted/30 space-y-4">
              <h3 className="font-medium flex items-center gap-2">
                <UserPlus className="h-4 w-4" />
                {t('users.membership.addToTenant')}
              </h3>
              
              {/* Tenant Selection */}
              <div>
                <label className="block text-sm font-medium mb-1">
                  {t('users.details.tenant')}
                </label>
                <select
                  value={selectedTenantId}
                  onChange={(e) => {
                    setSelectedTenantId(e.target.value);
                    setSelectedRoleId('');
                  }}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                >
                  <option value="">{t('users.membership.selectTenant')}</option>
                  {availableTenants.map((tenant) => (
                    <option key={tenant.id} value={tenant.id}>
                      {tenant.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Role Selection */}
              {selectedTenantId && (
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {t('users.details.role')}
                  </label>
                  <select
                    value={selectedRoleId}
                    onChange={(e) => setSelectedRoleId(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md bg-background"
                  >
                    <option value="">{t('users.membership.selectRole')}</option>
                    {roles?.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.name} {role.isSystem ? '(System)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => {
                    setShowAddForm(false);
                    setSelectedTenantId('');
                    setSelectedRoleId('');
                  }}
                  className="px-3 py-1.5 text-sm border rounded-md hover:bg-accent"
                >
                  {t('users.dialog.cancel')}
                </button>
                <button
                  onClick={handleAddMembership}
                  disabled={!selectedTenantId || !selectedRoleId || assignToTenant.isPending}
                  className="px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
                >
                  {t('users.membership.add')}
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowAddForm(true)}
              className="flex items-center gap-2 w-full px-4 py-3 border-2 border-dashed rounded-lg text-muted-foreground hover:border-primary hover:text-primary transition-colors"
            >
              <Plus className="h-4 w-4" />
              {t('users.membership.addToTenant')}
            </button>
          )}

          {/* Current Memberships */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              {t('users.details.memberships')}
            </h3>
            
            {memberships.length === 0 ? (
              <p className="text-sm text-muted-foreground p-3 bg-muted/30 rounded-lg">
                {t('users.details.noMemberships')}
              </p>
            ) : (
              <div className="space-y-2">
                {memberships.map((membership) => (
                  <MembershipRow
                    key={membership.id}
                    membership={membership}
                    onRemove={() => setConfirmRemove({
                      tenantId: membership.tenant.id,
                      tenantName: membership.tenant.name
                    })}
                    onDelete={() => setConfirmDelete({
                      tenantId: membership.tenant.id,
                      tenantName: membership.tenant.name,
                      status: membership.status,
                    })}
                    onRoleChange={(roleId) => handleRoleChange(membership.tenant.id, roleId)}
                    isUpdating={updateRole.isPending}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end p-4 border-t flex-shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium border rounded-md hover:bg-accent"
          >
            {t('users.dialog.cancel')}
          </button>
        </div>
      </div>

      {/* Confirm Remove Dialog */}
      {confirmRemove && (
        <div className="fixed inset-0 z-60 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setConfirmRemove(null)} />
          <div className="relative bg-card border rounded-lg shadow-xl p-6 max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-2">{t('users.membership.confirmRemove')}</h3>
            <p className="text-muted-foreground mb-4">
              {t('users.membership.confirmRemoveMessage', { tenant: confirmRemove.tenantName })}
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmRemove(null)}
                className="px-4 py-2 text-sm border rounded-md hover:bg-accent"
              >
                {t('users.dialog.cancel')}
              </button>
              <button
                onClick={handleRemoveMembership}
                disabled={removeFromTenant.isPending}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
              >
                {t('users.membership.remove')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Dialog */}
      {confirmDelete && (
        <div className="fixed inset-0 z-60 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setConfirmDelete(null)} />
          <div className="relative bg-card border rounded-lg shadow-xl p-6 max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-2 text-red-600">
              {t('users.membership.confirmDelete')}
            </h3>
            <p className="text-muted-foreground mb-4">
              {confirmDelete.status === 'invited'
                ? t('users.membership.confirmDeleteInvitation', { tenant: confirmDelete.tenantName })
                : t('users.membership.confirmDeleteActive', { tenant: confirmDelete.tenantName })
              }
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 text-sm border rounded-md hover:bg-accent"
              >
                {t('users.dialog.cancel')}
              </button>
              <button
                onClick={handleDeleteMembership}
                disabled={deleteMembership.isPending}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
              >
                {t('users.membership.deletePermanently')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Sub-component for membership row with inline role editing
function MembershipRow({
  membership,
  onRemove,
  onDelete,
  onRoleChange,
  isUpdating
}: {
  membership: Membership;
  onRemove: () => void;
  onDelete: () => void;
  onRoleChange: (roleId: string) => void;
  isUpdating: boolean;
}) {
  const t = useTranslations('superadmin');
  const [isEditingRole, setIsEditingRole] = useState(false);
  const [newRoleId, setNewRoleId] = useState(membership.role?.id || '');

  const { data: roles } = trpc.superadmin.getTenantRoles.useQuery(
    { tenantId: membership.tenant.id },
    { enabled: isEditingRole }
  );

  const handleSaveRole = () => {
    if (newRoleId && newRoleId !== membership.role?.id) {
      onRoleChange(newRoleId);
    }
    setIsEditingRole(false);
  };

  const statusConfig = {
    invited: { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-700 dark:text-yellow-400', label: 'Invited' },
    active: { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-400', label: 'Active' },
    suspended: { bg: 'bg-gray-100 dark:bg-gray-900/30', text: 'text-gray-700 dark:text-gray-400', label: 'Suspended' },
    inactive: { bg: 'bg-gray-100 dark:bg-gray-900/30', text: 'text-gray-700 dark:text-gray-400', label: 'Inactive' },
  };

  const status = statusConfig[membership.status];

  return (
    <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
      <div className="flex items-center gap-3 flex-1">
        <Building2 className="h-5 w-5 text-muted-foreground" />
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <p className="font-medium">{membership.tenant.name}</p>
            <span className={`text-xs px-2 py-0.5 rounded-full ${status.bg} ${status.text}`}>
              {status.label}
            </span>
          </div>
          {isEditingRole ? (
            <div className="flex items-center gap-2 mt-1">
              <select
                value={newRoleId}
                onChange={(e) => setNewRoleId(e.target.value)}
                className="text-xs px-2 py-1 border rounded bg-background"
                disabled={isUpdating}
              >
                {roles?.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
              <button
                onClick={handleSaveRole}
                disabled={isUpdating}
                className="text-xs text-primary hover:underline"
              >
                Save
              </button>
              <button
                onClick={() => setIsEditingRole(false)}
                className="text-xs text-muted-foreground hover:underline"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsEditingRole(true)}
              className="text-xs text-primary hover:underline"
            >
              {membership.role?.name || 'No role'} - {t('users.membership.changeRole')}
            </button>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={onRemove}
          className="p-1.5 text-orange-600 hover:bg-orange-100 dark:hover:bg-orange-900/30 rounded-md"
          title={t('users.membership.deactivate')}
        >
          <Ban className="h-4 w-4" />
        </button>
        <button
          onClick={onDelete}
          className="p-1.5 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-md"
          title={t('users.membership.delete')}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
