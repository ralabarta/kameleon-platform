/**
 * User Details Dialog
 *
 * Modal to view complete user information including:
 * - Basic info (name, email)
 * - Status and security (MFA, SuperAdmin)
 * - Tenant memberships with roles
 */

'use client';

import { X, User, Mail, Calendar, Shield, Building2, ChevronRight, ShieldCheck, ShieldOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { trpc } from '@/lib/trpc';

interface UserDetailsDialogProps {
  userId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: () => void;
  onManageMemberships: () => void;
}

export function UserDetailsDialog({ 
  userId, 
  isOpen, 
  onClose, 
  onEdit,
  onManageMemberships 
}: UserDetailsDialogProps) {
  const t = useTranslations('superadmin');

  const { data: user, isLoading } = trpc.superadmin.getUserDetails.useQuery(
    { userId: userId ?? '' },
    { enabled: isOpen && !!userId }
  );

  if (!isOpen || !userId) return null;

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
              <User className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">{user?.name || 'Loading...'}</h2>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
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
          ) : user ? (
            <div className="space-y-6">
              {/* Basic Info Section */}
              <section>
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  {t('users.details.basicInfo')}
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <User className="h-4 w-4" />
                      {t('users.details.name')}
                    </div>
                    <p className="font-medium">{user.name}</p>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <Mail className="h-4 w-4" />
                      {t('users.details.email')}
                    </div>
                    <p className="font-medium">{user.email}</p>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <Calendar className="h-4 w-4" />
                      {t('users.details.created')}
                    </div>
                    <p className="font-medium">{new Date(user.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <Calendar className="h-4 w-4" />
                      {t('users.details.updated')}
                    </div>
                    <p className="font-medium">{new Date(user.updatedAt).toLocaleDateString()}</p>
                  </div>
                </div>
              </section>

              {/* Security Section */}
              <section>
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  {t('users.details.security')}
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <Shield className="h-4 w-4" />
                      {t('users.details.mfaStatus')}
                    </div>
                    <div className="flex items-center gap-2">
                      {user.mfaEnabled ? (
                        <>
                          <ShieldCheck className="h-4 w-4 text-green-600" />
                          <span className="font-medium text-green-600">{t('users.status.mfaEnabled')}</span>
                        </>
                      ) : (
                        <>
                          <ShieldOff className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium text-muted-foreground">{t('users.status.mfaDisabled')}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                      <Shield className="h-4 w-4" />
                      {t('users.details.superAdmin')}
                    </div>
                    {user.isSuperAdmin ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                        <Shield className="h-3 w-3 mr-1" />
                        SuperAdmin
                      </span>
                    ) : (
                      <span className="text-muted-foreground">{t('no')}</span>
                    )}
                  </div>
                </div>
              </section>

              {/* Memberships Section */}
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                    {t('users.details.memberships')}
                  </h3>
                  <button
                    onClick={onManageMemberships}
                    className="text-xs text-primary hover:underline"
                  >
                    {t('users.actions.manageMemberships')}
                  </button>
                </div>
                {user.memberships.length === 0 ? (
                  <p className="text-sm text-muted-foreground p-3 bg-muted/30 rounded-lg">
                    {t('users.details.noMemberships')}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {user.memberships.map((membership) => (
                      <div
                        key={membership.id}
                        className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <Building2 className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <p className="font-medium">{membership.tenant.name}</p>
                            <p className="text-xs text-muted-foreground">{membership.tenant.slug}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                            {membership.role?.name || 'No role'}
                          </span>
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">User not found</p>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 p-4 border-t flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium border rounded-md hover:bg-accent"
          >
            {t('users.dialog.cancel')}
          </button>
          <button
            type="button"
            onClick={onEdit}
            className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
          >
            {t('users.actions.edit')}
          </button>
        </div>
      </div>
    </div>
  );
}
