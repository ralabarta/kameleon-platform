/**
 * Tenant Dialog Component
 *
 * Dialog for creating and editing tenants.
 * ALL fields are fully editable by SuperAdmin.
 */

'use client';

import { useState, useEffect } from 'react';
import { X, Building2, User, Shield, CreditCard } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

interface Membership {
  id: string;
  role?: { name: string } | null;
  user?: { name: string; email: string } | null;
}

interface TenantData {
  id: string;
  name: string;
  slug: string;
  status?: 'active' | 'deactivated' | 'archived';
  mfaRequired?: boolean;
  mfaEnforced?: boolean;
  subscription?: {
    planId?: string;
    planKey?: string;
    plan?: { id: string; name: string } | null;
  } | null;
  memberships?: Membership[];
}

interface TenantDialogProps {
  tenant?: TenantData;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function TenantDialog({ tenant, isOpen, onClose, onSuccess }: TenantDialogProps) {
  const t = useTranslations('superadmin');
  const isEditing = !!tenant;

  // Get admin from memberships
  const getAdminFromTenant = (tenantData?: TenantData) => {
    if (!tenantData?.memberships?.length) return { name: '', email: '' };
    const adminMembership = tenantData.memberships.find((m) => m.role?.name === 'Admin') 
      || tenantData.memberships.find((m) => m.role && m.user)
      || tenantData.memberships[0];
    return {
      name: adminMembership?.user?.name || '',
      email: adminMembership?.user?.email || '',
    };
  };

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    adminEmail: '',
    adminPassword: '',
    adminName: '',
    planId: '',
    status: 'active' as 'active' | 'deactivated' | 'archived',
    mfaRequired: false,
    mfaEnforced: false,
  });

  const { data: plans } = trpc.superadmin.getSubscriptionPlans.useQuery();

  const createTenant = trpc.superadmin.createTenant.useMutation({
    onSuccess: () => {
      toast.success(t('tenants.toast.created'));
      onSuccess();
      onClose();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const updateTenant = trpc.superadmin.updateTenant.useMutation({
    onSuccess: () => {
      toast.success(t('tenants.toast.updated'));
      onSuccess();
      onClose();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  useEffect(() => {
    if (tenant) {
      const admin = getAdminFromTenant(tenant);
      setFormData({
        name: tenant.name || '',
        slug: tenant.slug || '',
        adminEmail: admin.email,
        adminPassword: '',
        adminName: admin.name,
        planId: tenant.subscription?.planId || tenant.subscription?.plan?.id || '',
        status: tenant.status || 'active',
        mfaRequired: tenant.mfaRequired || false,
        mfaEnforced: tenant.mfaEnforced || false,
      });
    } else {
      setFormData({
        name: '',
        slug: '',
        adminEmail: '',
        adminPassword: '',
        adminName: '',
        planId: plans?.[0]?.id || '',
        status: 'active',
        mfaRequired: false,
        mfaEnforced: false,
      });
    }
  }, [tenant, plans]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isEditing) {
      await updateTenant.mutateAsync({
        tenantId: tenant.id,
        name: formData.name,
        slug: formData.slug,
        mfaRequired: formData.mfaRequired,
        mfaEnforced: formData.mfaEnforced,
        planId: formData.planId || undefined,
        status: formData.status,
        adminName: formData.adminName || undefined,
        adminEmail: formData.adminEmail || undefined,
      });
    } else {
      await createTenant.mutateAsync({
        name: formData.name,
        slug: formData.slug,
        adminEmail: formData.adminEmail,
        adminPassword: formData.adminPassword,
        adminName: formData.adminName,
        planId: formData.planId,
      });
    }
  };

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Dialog */}
      <div className="relative bg-card border rounded-lg shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-card z-10">
          <h2 className="text-lg font-semibold">
            {isEditing ? t('tenants.dialog.editTitle') : t('tenants.dialog.createTitle')}
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-accent rounded-md">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* === BASIC INFORMATION SECTION === */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground uppercase">
              <Building2 className="h-4 w-4" />
              {t('tenants.details.basicInfo')}
            </div>

            {/* Tenant Name */}
            <div>
              <label className="block text-sm font-medium mb-1">
                {t('tenants.dialog.tenantName')} *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => {
                  setFormData({
                    ...formData,
                    name: e.target.value,
                    slug: !isEditing ? generateSlug(e.target.value) : formData.slug,
                  });
                }}
                className="w-full px-3 py-2 border rounded-md bg-background"
                required
              />
            </div>

            {/* Tenant Slug */}
            <div>
              <label className="block text-sm font-medium mb-1">
                {t('tenants.dialog.tenantSlug')} *
              </label>
              <input
                type="text"
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                className="w-full px-3 py-2 border rounded-md bg-background"
                required
                pattern="[a-z0-9-]+"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {t('tenants.dialog.slugHint')}
              </p>
            </div>
          </div>

          {/* === ADMIN INFORMATION SECTION === */}
          <div className="border-t pt-4 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground uppercase">
              <User className="h-4 w-4" />
              {t('tenants.details.adminInfo')}
            </div>

            {/* Admin Name - always editable */}
            <div>
              <label className="block text-sm font-medium mb-1">
                {t('tenants.dialog.adminName')} {!isEditing && '*'}
              </label>
              <input
                type="text"
                value={formData.adminName}
                onChange={(e) => setFormData({ ...formData, adminName: e.target.value })}
                className="w-full px-3 py-2 border rounded-md bg-background"
                required={!isEditing}
                placeholder={isEditing ? t('tenants.dialog.leaveEmptyToKeep') : ''}
              />
            </div>

            {/* Admin Email - always editable */}
            <div>
              <label className="block text-sm font-medium mb-1">
                {t('tenants.dialog.adminEmail')} {!isEditing && '*'}
              </label>
              <input
                type="email"
                value={formData.adminEmail}
                onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value })}
                className="w-full px-3 py-2 border rounded-md bg-background"
                required={!isEditing}
                placeholder={isEditing ? t('tenants.dialog.leaveEmptyToKeep') : ''}
              />
            </div>

            {/* Admin Password - Only for create */}
            {!isEditing && (
              <div>
                <label className="block text-sm font-medium mb-1">
                  {t('tenants.dialog.adminPassword')} *
                </label>
                <input
                  type="password"
                  value={formData.adminPassword}
                  onChange={(e) => setFormData({ ...formData, adminPassword: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  required
                  minLength={8}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {t('tenants.dialog.passwordHint')}
                </p>
              </div>
            )}
          </div>

          {/* === SUBSCRIPTION SECTION === */}
          <div className="border-t pt-4 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground uppercase">
              <CreditCard className="h-4 w-4" />
              {t('tenants.details.subscription')}
            </div>

            {/* Plan Selection - always editable */}
            <div>
              <label className="block text-sm font-medium mb-1">
                {t('tenants.dialog.plan')} {!isEditing && '*'}
              </label>
              <select
                value={formData.planId}
                onChange={(e) => setFormData({ ...formData, planId: e.target.value })}
                className="w-full px-3 py-2 border rounded-md bg-background"
                required={!isEditing}
              >
                {isEditing && <option value="">{t('tenants.dialog.keepCurrentPlan')}</option>}
                {!isEditing && <option value="">{t('tenants.dialog.selectPlan')}</option>}
                {plans?.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name} {plan.priceMonthly ? `($${plan.priceMonthly}/mo)` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* === SECURITY SECTION === */}
          <div className="border-t pt-4 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground uppercase">
              <Shield className="h-4 w-4" />
              {t('tenants.details.security')}
            </div>

            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.mfaRequired}
                  onChange={(e) => setFormData({ ...formData, mfaRequired: e.target.checked })}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <div>
                  <p className="text-sm font-medium">{t('tenants.dialog.mfaRequired')}</p>
                  <p className="text-xs text-muted-foreground">
                    {t('tenants.dialog.mfaRequiredHint')}
                  </p>
                </div>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.mfaEnforced}
                  onChange={(e) => setFormData({ ...formData, mfaEnforced: e.target.checked })}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <div>
                  <p className="text-sm font-medium">{t('tenants.dialog.mfaEnforced')}</p>
                  <p className="text-xs text-muted-foreground">
                    {t('tenants.dialog.mfaEnforcedHint')}
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* === STATUS SECTION (only in edit mode) === */}
          {isEditing && (
            <div className="border-t pt-4 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground uppercase">
                {t('tenants.details.status')}
              </div>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'deactivated' | 'archived' })}
                className="w-full px-3 py-2 border rounded-md bg-background"
              >
                <option value="active">{t('tenants.status.active')}</option>
                <option value="deactivated">{t('tenants.status.deactivated')}</option>
                <option value="archived">{t('tenants.status.archived')}</option>
              </select>
            </div>
          )}

          {/* === ACTIONS === */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium border rounded-md hover:bg-accent"
            >
              {t('tenants.dialog.cancel')}
            </button>
            <button
              type="submit"
              disabled={createTenant.isPending || updateTenant.isPending}
              className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
            >
              {createTenant.isPending || updateTenant.isPending
                ? t('tenants.dialog.saving')
                : isEditing
                ? t('tenants.dialog.save')
                : t('tenants.dialog.create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
