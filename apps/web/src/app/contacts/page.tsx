'use client';

/**
 * Contacts Page
 *
 * Main contacts list page with collapsible filter panel and pagination.
 * Styled to match SuperAdmin TenantsList pattern.
 */

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { trpc } from '@/lib/trpc';
import { AppShell } from '@/components/layout/app-shell';
import { ContactsList } from '@/components/contacts/contacts-list';
import { ContactForm } from '@/components/contacts/contact-form';
import { PermissionGate } from '@/components/rbac';
import { PLATFORM_PERMISSIONS } from '@kameleon/platform-types';
import { Plus, Filter, RefreshCw, Search, X } from 'lucide-react';

type ContactType = 'individual' | 'company' | undefined;
type ActiveFilter = boolean | undefined;

const PAGE_SIZE = 25;

export default function ContactsPage() {
  const t = useTranslations('contacts');

  // Pagination state
  const [page, setPage] = useState(1);

  // Filter state
  const [showFilters, setShowFilters] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<ContactType>(undefined);
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>(true);

  // Form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingContactId, setEditingContactId] = useState<string | null>(null);

  // Fetch contacts with filters and pagination
  const { data, isLoading, refetch } = trpc.contacts.list.useQuery({
    search: search || undefined,
    type: typeFilter,
    isActive: activeFilter,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });

  const contacts = data?.contacts || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const hasActiveFilters = search || typeFilter || activeFilter !== true;

  const clearFilters = () => {
    setSearch('');
    setTypeFilter(undefined);
    setActiveFilter(true);
    setPage(1);
  };

  const handleCreateNew = () => {
    setEditingContactId(null);
    setIsFormOpen(true);
  };

  const handleEdit = (contactId: string) => {
    setEditingContactId(contactId);
    setIsFormOpen(true);
  };

  const handleFormClose = () => {
    setIsFormOpen(false);
    setEditingContactId(null);
  };

  const handleFormSuccess = () => {
    handleFormClose();
    refetch();
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  // Reset page when filters change
  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleTypeChange = (value: ContactType) => {
    setTypeFilter(value);
    setPage(1);
  };

  const handleActiveChange = (value: ActiveFilter) => {
    setActiveFilter(value);
    setPage(1);
  };

  return (
    <AppShell>
      <div className="p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
            <p className="text-muted-foreground mt-1">{t('subtitle')}</p>
          </div>
          <div className="flex items-center gap-2">
            <PermissionGate permission={PLATFORM_PERMISSIONS.CONTACT_CREATE}>
              <button
                onClick={handleCreateNew}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
              >
                <Plus className="h-4 w-4" />
                {t('create')}
              </button>
            </PermissionGate>
          </div>
        </div>

        {/* Action Bar */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder={t('search')}
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-9 pr-4 py-2 border rounded-md text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 w-64"
              />
            </div>

            {/* Filter count badge */}
            {hasActiveFilters && (
              <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
                {[search, typeFilter, activeFilter !== true].filter(Boolean).length} filters
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => refetch()}
              className="p-2 hover:bg-accent rounded-md"
              title="Refresh"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-3 py-2 border rounded-md text-sm hover:bg-accent ${
                showFilters ? 'bg-accent' : ''
              }`}
            >
              <Filter className="h-4 w-4" />
              {t('filters.title')}
            </button>
          </div>
        </div>

        {/* Collapsible Filter Panel */}
        {showFilters && (
          <div className="mb-4 p-4 bg-muted/30 border rounded-lg">
            <div className="flex flex-wrap items-center gap-4">
              {/* Type Filter */}
              <select
                value={typeFilter || ''}
                onChange={(e) => handleTypeChange(e.target.value as ContactType || undefined)}
                className="px-3 py-2 border rounded-md text-sm bg-background"
              >
                <option value="">{t('filters.allTypes')}</option>
                <option value="individual">{t('types.individual')}</option>
                <option value="company">{t('types.company')}</option>
              </select>

              {/* Active Filter */}
              <select
                value={activeFilter === undefined ? '' : activeFilter ? 'active' : 'archived'}
                onChange={(e) => {
                  const v = e.target.value;
                  handleActiveChange(v === '' ? undefined : v === 'active');
                }}
                className="px-3 py-2 border rounded-md text-sm bg-background"
              >
                <option value="">{t('filters.all')}</option>
                <option value="active">{t('filters.active')}</option>
                <option value="archived">{t('filters.archived')}</option>
              </select>

              {/* Clear Filters */}
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="flex items-center gap-1 px-3 py-1.5 text-sm text-destructive hover:bg-destructive/10 rounded-md"
                >
                  <X className="h-4 w-4" />
                  {t('filters.clear')}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Contacts List */}
        <ContactsList
          contacts={contacts}
          total={total}
          page={page}
          pageSize={PAGE_SIZE}
          totalPages={totalPages}
          isLoading={isLoading}
          onEdit={handleEdit}
          onRefresh={refetch}
          onPageChange={handlePageChange}
        />

        {/* Create/Edit Form Modal */}
        {isFormOpen && (
          <ContactForm
            contactId={editingContactId}
            onClose={handleFormClose}
            onSuccess={handleFormSuccess}
          />
        )}
      </div>
    </AppShell>
  );
}
