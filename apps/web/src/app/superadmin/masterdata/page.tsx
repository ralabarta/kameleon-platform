'use client';

/**
 * Master Data Dashboard
 *
 * Grid view for managing platform master data and module data.
 * Shows categories as movable cards.
 */

import { useState } from 'react';
import Link from 'next/link';
import { trpc } from '@/lib/trpc';
import {
  Globe,
  DollarSign,
  Users,
  Package,
  Settings,
  ChevronRight,
  Loader2,
  Database,
  Sparkles,
  FolderKanban,
  Clock,
  Workflow,
  Layers,
} from 'lucide-react';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

// Platform Master Data Categories
const platformCategories = [
  {
    key: 'countries',
    icon: Globe,
    href: '/superadmin/masterdata/countries',
    color: 'bg-blue-500',
  },
  {
    key: 'currencies',
    icon: DollarSign,
    href: '/superadmin/masterdata/currencies',
    color: 'bg-green-500',
  },
  {
    key: 'workflows',
    icon: Workflow,
    href: '/superadmin/masterdata/workflows',
    color: 'bg-orange-500',
  },
  {
    key: 'workItemTypes',
    icon: Layers,
    href: '/superadmin/masterdata/work-item-types',
    color: 'bg-indigo-500',
  },
];

// Module-based categories (will be dynamic based on active modules)
const moduleIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  contacts: Users,
  'project-management': FolderKanban,
  'time-tracking': Clock,
};

export default function MasterDataPage() {
  const t = useTranslations('superadmin');
  const [isSeeding, setIsSeeding] = useState(false);

  // Get active modules for dynamic categories
  const { data: modules } = trpc.superadmin.listPlatformModules.useQuery();

  // Seed mutations
  const seedAll = trpc.masterdata.seedAll.useMutation({
    onSuccess: (data) => {
      toast.success(`Seeded ${data.currencies} currencies and ${data.countries} countries`);
    },
    onError: (err) => toast.error(err.message),
    onSettled: () => setIsSeeding(false),
  });

  const handleSeedData = () => {
    setIsSeeding(true);
    seedAll.mutate();
  };

  // Filter modules that have data management
  const activeModules = modules?.filter((m) => m.isCore || m.enabled) || [];
  const moduleCategories = activeModules
    .filter((m) => ['contacts', 'project-management', 'time-tracking'].includes(m.key)) // Only modules with master data management
    .map((m) => ({
      key: m.key,
      name: m.name,
      icon: moduleIcons[m.key] || Package,
      href: `/superadmin/masterdata/modules/${m.key}`,
      color: 'bg-purple-500',
    }));

  return (
    <div className="page-padding">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
            <Database className="h-5 w-5 sm:h-7 sm:w-7" />
            {t('nav.masterData')}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t('masterdata.description', {
              fallback: 'Manage platform-wide reference data and module configuration',
            })}
          </p>
        </div>
        <button
          onClick={handleSeedData}
          disabled={isSeeding}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
        >
          {isSeeding ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          {t('masterdata.seedData', { fallback: 'Seed Initial Data' })}
        </button>
      </div>

      {/* Platform Data Section */}
      <section className="mb-10">
        <h2 className="text-base sm:text-lg font-semibold mb-4 flex items-center gap-2">
          <Settings className="h-5 w-5 text-muted-foreground" />
          {t('masterdata.platformData', { fallback: 'Platform Data' })}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {platformCategories.map((category) => {
            const Icon = category.icon;
            return (
              <Link
                key={category.key}
                href={category.href}
                className="group relative bg-card border rounded-xl p-6 hover:shadow-lg hover:border-primary/50 transition-all duration-200"
              >
                <div className="flex items-start justify-between">
                  <div className={`p-3 rounded-lg ${category.color} text-white`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
                <h3 className="mt-4 font-semibold text-lg">
                  {t(`masterdata.${category.key}.title`, { fallback: category.key })}
                </h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {t(`masterdata.${category.key}.description`, {
                    fallback: `Manage ${category.key}`,
                  })}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Module Data Section */}
      <section>
        <h2 className="text-base sm:text-lg font-semibold mb-4 flex items-center gap-2">
          <Package className="h-5 w-5 text-muted-foreground" />
          {t('masterdata.moduleData', { fallback: 'Module Data' })}
        </h2>
        {moduleCategories.length === 0 ? (
          <div className="bg-card border rounded-xl p-8 text-center">
            <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              {t('masterdata.noModules', { fallback: 'No modules with data management available' })}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {moduleCategories.map((category) => {
              const Icon = category.icon;
              return (
                <Link
                  key={category.key}
                  href={category.href}
                  className="group relative bg-card border rounded-xl p-6 hover:shadow-lg hover:border-primary/50 transition-all duration-200"
                >
                  <div className="flex items-start justify-between">
                    <div className={`p-3 rounded-lg ${category.color} text-white`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                  <h3 className="mt-4 font-semibold text-lg">{category.name}</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {t(`masterdata.modules.${category.key}.description`, {
                      fallback: `Manage all ${category.name.toLowerCase()} data across tenants`,
                    })}
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
