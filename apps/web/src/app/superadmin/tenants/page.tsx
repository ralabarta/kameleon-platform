/**
 * Tenants Management Page
 *
 * SuperAdmin page for managing all tenants.
 * Features:
 * - List all tenants with pagination
 * - Create new tenants
 * - View tenant details
 * - Edit tenant settings
 * - Deactivate/Archive tenants
 */

'use client';

import { useState } from 'react';
import { Building2, Plus, RefreshCw, Filter } from 'lucide-react';
import { TenantsList } from '@/components/superadmin/tenants-list';
import { TenantDialog } from '@/components/superadmin/tenant-dialog';
import { TenantDetailsDialog, TenantDetails } from '@/components/superadmin/tenant-details-dialog';
import { useTranslations } from 'next-intl';
import { trpc } from '@/lib/trpc';

export default function TenantsPage() {
  const t = useTranslations('superadmin');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState<TenantDetails | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const utils = trpc.useUtils();

  const handleView = (tenant: TenantDetails) => {
    setSelectedTenant(tenant);
    setIsDetailsDialogOpen(true);
  };

  const handleEdit = (tenant: TenantDetails) => {
    setSelectedTenant(tenant);
    setIsEditDialogOpen(true);
  };

  const handleEditFromDetails = (tenantData: TenantDetails) => {
    // Update selectedTenant with full data from details before opening edit dialog
    setSelectedTenant(tenantData);
    setIsDetailsDialogOpen(false);
    setIsEditDialogOpen(true);
  };

  const handleCloseCreate = () => {
    setIsCreateDialogOpen(false);
  };

  const handleCloseEdit = () => {
    setIsEditDialogOpen(false);
    setSelectedTenant(null);
  };

  const handleCloseDetails = () => {
    setIsDetailsDialogOpen(false);
    setSelectedTenant(null);
  };

  const handleSuccess = () => {
    utils.superadmin.getTenants.invalidate();
    utils.superadmin.getDashboard.invalidate();
  };

  return (
    <div className="page-padding">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Building2 className="h-6 w-6 sm:h-8 sm:w-8 text-primary flex-shrink-0" />
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">{t('tenants.title')}</h1>
            <p className="text-sm sm:text-base text-muted-foreground">{t('tenants.description')}</p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsCreateDialogOpen(true)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 text-sm"
          >
            <Plus className="h-4 w-4" />
            <span className="sm:inline">{t('tenants.create')}</span>
          </button>
          <div className="flex items-center gap-1 border rounded-lg p-1">
            <button
              onClick={() => utils.superadmin.getTenants.invalidate()}
              className="p-2 hover:bg-accent rounded-md"
              title={t('tenants.refresh')}
            >
              <RefreshCw className="h-5 w-5" />
            </button>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`p-2 hover:bg-accent rounded-md ${showFilters ? 'bg-accent' : ''}`}
              title={t('tenants.filters.title')}
            >
              <Filter className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      <TenantsList
        onEdit={handleEdit as (tenant: unknown) => void}
        onView={handleView as (tenant: unknown) => void}
        showFilters={showFilters}
        onToggleFilters={() => setShowFilters(!showFilters)}
      />

      {/* Create Dialog */}
      <TenantDialog
        isOpen={isCreateDialogOpen}
        onClose={handleCloseCreate}
        onSuccess={handleSuccess}
      />

      {/* Edit Dialog */}
      <TenantDialog
        tenant={selectedTenant || undefined}
        isOpen={isEditDialogOpen}
        onClose={handleCloseEdit}
        onSuccess={handleSuccess}
      />

      {/* Details Dialog */}
      <TenantDetailsDialog
        tenant={selectedTenant}
        isOpen={isDetailsDialogOpen}
        onClose={handleCloseDetails}
        onEdit={handleEditFromDetails}
      />
    </div>
  );
}
