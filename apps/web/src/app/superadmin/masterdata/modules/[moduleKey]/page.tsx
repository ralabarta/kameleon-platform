'use client';

/**
 * Module Data Management Page
 *
 * Dynamic page for managing module data across all tenants.
 * Currently supports: contacts
 */

import { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { trpc } from '@/lib/trpc';
import {
  Users,
  ChevronLeft,
  Search,
  Building2,
  Eye,
  Package,
  ChevronRight,
  FolderKanban,
  Clock,
} from 'lucide-react';

// Module configuration
const moduleConfig: Record<
  string,
  {
    title: string;
    icon: React.ComponentType<{ className?: string }>;
    description: string;
  }
> = {
  contacts: {
    title: 'Contacts',
    icon: Users,
    description: 'View and manage contacts across all tenants',
  },
  'project-management': {
    title: 'Projects',
    icon: FolderKanban,
    description: 'View and manage projects across all tenants',
  },
  'time-tracking': {
    title: 'Time Tracking',
    icon: Clock,
    description: 'View and manage time entries across all tenants',
  },
};

export default function ModuleDataPage() {
  const params = useParams();
  const moduleKey = params.moduleKey as string;
  const [search, setSearch] = useState('');
  const [selectedTenant, setSelectedTenant] = useState<string>('');

  // Get module config
  const config = moduleConfig[moduleKey];

  // Get tenants for filter
  const { data: tenantsData } = trpc.superadmin.getTenants.useQuery({
    pageSize: 100,
    includeInactive: false,
  });
  const tenants = tenantsData?.tenants || [];

  // For contacts module, we'd need a superadmin endpoint to list contacts across tenants
  // This is a placeholder - the actual implementation would require a new API endpoint
  const isValidModule = !!config;

  if (!isValidModule) {
    return (
      <div className="p-8">
        <div className="text-center py-16">
          <Package className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
          <h1 className="text-2xl font-bold mb-2">Module Not Found</h1>
          <p className="text-muted-foreground mb-4">
            The module &quot;{moduleKey}&quot; is not available for data management.
          </p>
          <Link
            href="/superadmin/masterdata"
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md"
          >
            <ChevronLeft className="h-4 w-4" />
            Back to Master Data
          </Link>
        </div>
      </div>
    );
  }

  const Icon = config.icon;

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 text-muted-foreground text-sm mb-2">
            <Link href="/superadmin/masterdata" className="hover:text-primary">
              Master Data
            </Link>
            <ChevronLeft className="h-4 w-4 rotate-180" />
            <span>{config.title}</span>
          </div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Icon className="h-7 w-7" />
            {config.title} (All Tenants)
          </h1>
          <p className="text-muted-foreground mt-1">{config.description}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder={`Search ${config.title.toLowerCase()}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-md bg-background"
          />
        </div>
        <select
          value={selectedTenant}
          onChange={(e) => setSelectedTenant(e.target.value)}
          className="px-3 py-2 border rounded-md bg-background min-w-[200px]"
        >
          <option value="">All Tenants</option>
          {tenants.map((tenant) => (
            <option key={tenant.id} value={tenant.id}>
              {tenant.name}
            </option>
          ))}
        </select>
      </div>

      {/* Content by Module */}
      {moduleKey === 'contacts' && (
        <ContactsModuleContent
          search={search}
          tenantId={selectedTenant || undefined}
          tenants={tenants}
        />
      )}
      {moduleKey === 'project-management' && (
        <ProjectsModuleContent
          search={search}
          tenantId={selectedTenant || undefined}
          tenants={tenants}
        />
      )}
      {moduleKey === 'time-tracking' && (
        <TimeTrackingModuleContent
          search={search}
          tenantId={selectedTenant || undefined}
          tenants={tenants}
        />
      )}
    </div>
  );
}

// Common props for module content components
interface ModuleContentProps {
  search: string;
  tenantId?: string;
  tenants: Array<{ id: string; name: string; slug: string }>;
}

// Contacts Module Content
function ContactsModuleContent({ search, tenantId, tenants }: ModuleContentProps) {
  return (
    <div className="space-y-6">
      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 dark:bg-blue-900/20 dark:border-blue-800">
        <p className="text-sm text-blue-800 dark:text-blue-200">
          <strong>Note:</strong> Select a tenant from the dropdown above to view their contacts, or
          click on a tenant below to access their contacts directly.
        </p>
      </div>

      {/* Tenant Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tenants
          .filter((t) => !tenantId || t.id === tenantId)
          .filter((t) => !search || t.name.toLowerCase().includes(search.toLowerCase()))
          .map((tenant) => (
            <div
              key={tenant.id}
              className="bg-card border rounded-lg p-4 hover:shadow-md hover:border-primary/50 transition-all"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Building2 className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{tenant.name}</h3>
                    <p className="text-xs text-muted-foreground">{tenant.slug}</p>
                  </div>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="h-4 w-4" />
                  <span>Contacts</span>
                </div>
                <Link
                  href={`/superadmin/masterdata/modules/contacts/${tenant.id}`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
                >
                  <Eye className="h-3 w-3" />
                  View
                  <ChevronRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))}
      </div>

      {tenants.length === 0 && (
        <div className="text-center py-12">
          <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No tenants found</p>
        </div>
      )}
    </div>
  );
}

// Projects Module Content
function ProjectsModuleContent({ search, tenantId, tenants }: ModuleContentProps) {
  return (
    <div className="space-y-6">
      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 dark:bg-blue-900/20 dark:border-blue-800">
        <p className="text-sm text-blue-800 dark:text-blue-200">
          <strong>Note:</strong> Select a tenant from the dropdown above to view their projects, or
          click on a tenant below to access their projects directly.
        </p>
      </div>

      {/* Tenant Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tenants
          .filter((t) => !tenantId || t.id === tenantId)
          .filter((t) => !search || t.name.toLowerCase().includes(search.toLowerCase()))
          .map((tenant) => (
            <div
              key={tenant.id}
              className="bg-card border rounded-lg p-4 hover:shadow-md hover:border-primary/50 transition-all"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Building2 className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{tenant.name}</h3>
                    <p className="text-xs text-muted-foreground">{tenant.slug}</p>
                  </div>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <FolderKanban className="h-4 w-4" />
                  <span>Projects</span>
                </div>
                <Link
                  href={`/superadmin/masterdata/modules/project-management/${tenant.id}`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
                >
                  <Eye className="h-3 w-3" />
                  View
                  <ChevronRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))}
      </div>

      {tenants.length === 0 && (
        <div className="text-center py-12">
          <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No tenants found</p>
        </div>
      )}
    </div>
  );
}

// Time Tracking Module Content
function TimeTrackingModuleContent({ search, tenantId, tenants }: ModuleContentProps) {
  return (
    <div className="space-y-6">
      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 dark:bg-blue-900/20 dark:border-blue-800">
        <p className="text-sm text-blue-800 dark:text-blue-200">
          <strong>Note:</strong> Select a tenant from the dropdown above to view their time entries,
          or click on a tenant below to access their time tracking directly.
        </p>
      </div>

      {/* Tenant Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tenants
          .filter((t) => !tenantId || t.id === tenantId)
          .filter((t) => !search || t.name.toLowerCase().includes(search.toLowerCase()))
          .map((tenant) => (
            <div
              key={tenant.id}
              className="bg-card border rounded-lg p-4 hover:shadow-md hover:border-primary/50 transition-all"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Building2 className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{tenant.name}</h3>
                    <p className="text-xs text-muted-foreground">{tenant.slug}</p>
                  </div>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span>Time Entries</span>
                </div>
                <Link
                  href={`/superadmin/masterdata/modules/time-tracking/${tenant.id}`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
                >
                  <Eye className="h-3 w-3" />
                  View
                  <ChevronRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))}
      </div>

      {tenants.length === 0 && (
        <div className="text-center py-12">
          <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No tenants found</p>
        </div>
      )}
    </div>
  );
}
