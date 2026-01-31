'use client';

/**
 * Tenant Selector Component
 *
 * Enhanced tenant selector with search and filtering.
 */

import React, { useState, useMemo } from 'react';
import { Search, Building2, Check, ChevronDown, Plus } from 'lucide-react';
import { trpc } from '@/lib/trpc';

interface TenantSelectorProps {
  /** Currently selected tenant ID */
  selectedTenantId?: string;
  /** Callback when tenant is selected */
  onSelect: (tenantId: string, slug: string) => void;
  /** Whether to show create option */
  showCreateOption?: boolean;
  /** Callback for create action */
  onCreate?: () => void;
}

interface Tenant {
  id: string;
  name: string;
  slug: string;
  role?: string;
  planName?: string;
}

export function TenantSelector({
  selectedTenantId,
  onSelect,
  showCreateOption = false,
  onCreate,
}: TenantSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch user's tenants via membership list
  const { data: membershipsData, isLoading } = trpc.membership.list.useQuery({
    limit: 100,
    offset: 0,
  });
  const memberships = membershipsData?.memberships;

  // Map memberships to tenants
  const tenants: Tenant[] = useMemo(() => {
    if (!memberships) return [];
    return memberships.map((m) => ({
      id: m.user.id, // membership doesn't have tenant, needs review
      name: m.user.name || m.user.email,
      slug: m.user.email.split('@')[0], // temporary
      role: m.role?.name,
    }));
  }, [memberships]);

  // Filter tenants by search
  const filteredTenants = useMemo(() => {
    if (!searchQuery.trim()) return tenants;
    const query = searchQuery.toLowerCase();
    return tenants.filter(
      (t) => t.name.toLowerCase().includes(query) || t.slug.toLowerCase().includes(query)
    );
  }, [tenants, searchQuery]);

  // Get selected tenant
  const selectedTenant = tenants.find((t) => t.id === selectedTenantId);

  const handleSelect = (tenant: Tenant) => {
    onSelect(tenant.id, tenant.slug);
    setIsOpen(false);
    setSearchQuery('');
  };

  return (
    <div className="relative">
      {/* Trigger button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 border rounded-lg hover:bg-accent min-w-[200px]"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <Building2 className="h-4 w-4 text-muted-foreground" />
        <span className="flex-1 text-left truncate">
          {selectedTenant?.name || 'Select organization...'}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-muted-foreground transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Dropdown */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />

          {/* Dropdown content */}
          <div className="absolute top-full left-0 mt-1 w-72 bg-popover border rounded-lg shadow-lg z-50">
            {/* Search input */}
            <div className="p-2 border-b">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search organizations..."
                  className="w-full pl-8 pr-3 py-2 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                  autoFocus
                  aria-label="Search organizations"
                />
              </div>
            </div>

            {/* Tenant list */}
            <div className="max-h-64 overflow-y-auto p-1" role="listbox" aria-label="Organizations">
              {isLoading ? (
                <div className="py-6 text-center text-sm text-muted-foreground">Loading...</div>
              ) : filteredTenants.length === 0 ? (
                <div className="py-6 text-center text-sm text-muted-foreground">
                  {searchQuery ? 'No matching organizations' : 'No organizations'}
                </div>
              ) : (
                filteredTenants.map((tenant) => (
                  <button
                    key={tenant.id}
                    onClick={() => handleSelect(tenant)}
                    className={`w-full flex items-start gap-3 px-3 py-2 rounded-md text-left hover:bg-accent ${
                      tenant.id === selectedTenantId ? 'bg-accent' : ''
                    }`}
                    role="option"
                    aria-selected={tenant.id === selectedTenantId}
                  >
                    <Building2 className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium truncate">{tenant.name}</span>
                        {tenant.id === selectedTenantId && (
                          <Check className="h-4 w-4 text-primary" />
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{tenant.slug}</span>
                        {tenant.role && (
                          <>
                            <span>•</span>
                            <span>{tenant.role}</span>
                          </>
                        )}
                        {tenant.planName && (
                          <>
                            <span>•</span>
                            <span className="text-primary">{tenant.planName}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>

            {/* Create option */}
            {showCreateOption && onCreate && (
              <div className="border-t p-1">
                <button
                  onClick={() => {
                    onCreate();
                    setIsOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-primary hover:bg-accent rounded-md"
                >
                  <Plus className="h-4 w-4" />
                  Create new organization
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Inline tenant badge with quick switch
 */
export function TenantBadge({
  name,
  slug,
  onClick,
}: {
  name: string;
  slug: string;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-muted rounded-full text-sm hover:bg-muted/80"
    >
      <Building2 className="h-3.5 w-3.5" />
      <span className="font-medium">{name}</span>
      <span className="text-muted-foreground">({slug})</span>
    </button>
  );
}

export default TenantSelector;
