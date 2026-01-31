/**
 * SuperAdmin Invite User Dialog
 *
 * Dialog for SuperAdmin to invite new users to any tenant.
 * Creates user if doesn't exist and sends invitation email.
 */

'use client';

import { useState, useEffect } from 'react';
import { X, UserPlus, Building2, Loader2 } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

interface SuperAdminInviteDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function SuperAdminInviteDialog({
  isOpen,
  onClose,
  onSuccess,
}: SuperAdminInviteDialogProps) {
  const t = useTranslations('superadmin');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [selectedTenantId, setSelectedTenantId] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState('');

  // Get tenants for dropdown
  const { data: tenantsData, isLoading: tenantsLoading } = trpc.superadmin.getTenants.useQuery(
    { includeInactive: false },
    { enabled: isOpen }
  );
  const tenants = tenantsData?.tenants || [];

  // Get roles for selected tenant
  const { data: rolesData, isLoading: rolesLoading } = trpc.superadmin.getTenantRoles.useQuery(
    { tenantId: selectedTenantId },
    { enabled: isOpen && !!selectedTenantId }
  );
  const roles = rolesData || [];

  // Reset form when dialog opens/closes
  useEffect(() => {
    if (!isOpen) {
      setEmail('');
      setName('');
      setSelectedTenantId('');
      setSelectedRoleId('');
    }
  }, [isOpen]);

  // Reset role when tenant changes
  useEffect(() => {
    setSelectedRoleId('');
  }, [selectedTenantId]);

  const inviteMutation = trpc.superadmin.inviteToTenant.useMutation({
    onSuccess: (data) => {
      const message = data.isNewUser
        ? t('users.invite.successNewUser')
        : t('users.invite.successExisting');
      toast.success(message);
      onSuccess();
      onClose();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedTenantId) {
      toast.error(t('users.invite.selectTenantRequired'));
      return;
    }

    inviteMutation.mutate({
      email,
      name,
      tenantId: selectedTenantId,
      roleId: selectedRoleId || undefined,
    });
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-50"
        onClick={onClose}
      />

      {/* Dialog */}
      <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
        <div
          className="bg-card border rounded-lg shadow-lg w-full max-w-md"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b">
            <div className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold">{t('users.invite.title')}</h2>
            </div>
            <button
              onClick={onClose}
              className="p-1 hover:bg-accent rounded-md"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-4 space-y-4">
            {/* Tenant Selector */}
            <div>
              <label className="block text-sm font-medium mb-1">
                <div className="flex items-center gap-1">
                  <Building2 className="h-4 w-4" />
                  {t('users.invite.tenant')} <span className="text-destructive">*</span>
                </div>
              </label>
              <select
                value={selectedTenantId}
                onChange={(e) => setSelectedTenantId(e.target.value)}
                className="w-full px-3 py-2 border rounded-md bg-background"
                required
                disabled={tenantsLoading}
              >
                <option value="">{t('users.invite.selectTenant')}</option>
                {tenants.map((tenant) => (
                  <option key={tenant.id} value={tenant.id}>
                    {tenant.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium mb-1">
                {t('users.invite.email')} <span className="text-destructive">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border rounded-md bg-background"
                placeholder="user@example.com"
                required
              />
            </div>

            {/* Name */}
            <div>
              <label className="block text-sm font-medium mb-1">
                {t('users.invite.name')} <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border rounded-md bg-background"
                placeholder="John Doe"
                required
              />
            </div>

            {/* Role Selector (optional) */}
            {selectedTenantId && (
              <div>
                <label className="block text-sm font-medium mb-1">
                  {t('users.invite.role')} <span className="text-muted-foreground">({t('users.invite.optional')})</span>
                </label>
                <select
                  value={selectedRoleId}
                  onChange={(e) => setSelectedRoleId(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  disabled={rolesLoading}
                >
                  <option value="">{t('users.invite.defaultRole')}</option>
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Info message */}
            <div className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-md">
              {t('users.invite.infoMessage')}
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm border rounded-md hover:bg-accent"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={inviteMutation.isPending || !selectedTenantId}
                className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
              >
                {inviteMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('users.invite.sendInvitation')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
