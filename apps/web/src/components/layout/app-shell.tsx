/**
 * App Shell
 *
 * Main application layout with responsive sidebar and header.
 * Features:
 * - Collapsible sidebar on mobile (slide-out drawer)
 * - Hamburger menu button for mobile navigation
 * - Dynamic navigation based on enabled modules
 * - Maintenance mode banners
 */

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  Users,
  LayoutDashboard,
  Settings,
  LogOut,
  FolderKanban,
  Clock,
  Receipt,
  FileText,
  Sparkles,
  BarChart3,
  Box,
  Boxes,
  Shield,
  Crown,
  User,
  Sliders,
  ChevronDown,
  Wrench,
  AlertTriangle,
  Menu,
  X,
} from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '@/lib/auth/useAuth';
import { useMaintenance } from '@/lib/maintenance';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { LanguageSwitcher } from '@/components/language-switcher';
import { useTranslations } from 'next-intl';
import { useMobileNav } from '@/hooks/use-mobile-nav';
import { useHasPermission, usePermissions } from '@/lib/permission-context';
import { PLATFORM_PERMISSIONS } from '@kameleon/platform-types';

interface AppShellProps {
  children: React.ReactNode;
}

// Icon mapping for modules
const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Shield,
  FolderKanban,
  Clock,
  Receipt,
  Users,
  FileText,
  Sparkles,
  BarChart3,
  Box,
  Boxes,
};

// Navigation items with translation keys
const getBaseNavigation = (t: ReturnType<typeof useTranslations>) => [
  { name: t('nav.dashboard'), href: '/dashboard', icon: LayoutDashboard, moduleKey: null },
  { name: t('nav.members'), href: '/members', icon: Users, moduleKey: null },
];

const getSettingsNavigation = (t: ReturnType<typeof useTranslations>) => [
  { name: t('nav.settings'), href: '/settings/general', icon: Settings, moduleKey: null },
  { name: t('nav.roles'), href: '/settings/roles', icon: Shield, moduleKey: null },
  { name: t('nav.modules'), href: '/settings/modules', icon: Boxes, moduleKey: null },
  { name: t('nav.auditLog'), href: '/settings/audit', icon: FileText, moduleKey: null },
];

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const { user, logout, isLoading: isAuthLoading } = useAuth();
  const { platformMaintenance, maintenanceMessage, isModuleDisabled } = useMaintenance();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const t = useTranslations();
  const {
    isOpen: isMobileMenuOpen,
    toggle: toggleMobileMenu,
    close: closeMobileMenu,
  } = useMobileNav();

  // Fetch tenant info to display name in header
  const { data: tenantInfo } = trpc.tenant.getCurrent.useQuery(undefined, {
    refetchOnWindowFocus: false,
    staleTime: 1 * 60 * 1000, // 1 minute - refresh when tenant name changes
  });

  // Get translated navigation
  const baseNavigation = getBaseNavigation(t);
  const settingsNavigation = getSettingsNavigation(t);

  // Check if user is Admin (has user management permission)
  const isAdmin = useHasPermission(PLATFORM_PERMISSIONS.USER_MANAGE);

  // Get permissions loading state
  const { isLoading: isPermissionsLoading } = usePermissions();

  // Fetch enabled modules for navigation - cache aggressively since modules rarely change
  const { data: enabledModules } = trpc.modules.getNavigationModules.useQuery(undefined, {
    staleTime: 10 * 60 * 1000, // 10 minutes - modules rarely change
  });

  // Check if user is SuperAdmin - use moderate caching to prevent stale data after logout/login
  const { data: superAdminCheck } = trpc.superadmin.isSuperAdmin.useQuery(undefined, {
    refetchOnWindowFocus: false,
    staleTime: 2 * 60 * 1000, // 2 minutes - reduced from 30 to prevent cross-session contamination
  });
  const isSuperAdmin = !!superAdminCheck?.isSuperAdmin;

  // EARLY RETURN: Show loading screen while auth or permissions are loading
  // All hooks must be called before this point
  if (isAuthLoading || isPermissionsLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <LayoutDashboard className="h-12 w-12 text-primary animate-pulse mx-auto mb-4" />
          <p className="text-muted-foreground">
            {isAuthLoading
              ? t('labels.loading') || 'Loading...'
              : t('labels.verifyingPermissions') || 'Verifying permissions...'}
          </p>
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out successfully');
    } catch {
      toast.error('Logout failed');
    }
  };

  // Handle click on disabled item
  const handleDisabledClick = (itemName: string) => {
    toast.info(t('modules.maintenance') || `${itemName} is under maintenance`);
  };

  // Render navigation item (either link or disabled button)
  const renderNavItem = (
    item: {
      name: string;
      href: string;
      icon: React.ComponentType<{ className?: string }>;
      moduleKey: string | null;
    },
    isActive: boolean,
    isDisabled: boolean
  ) => {
    const Icon = item.icon;

    if (isDisabled || (platformMaintenance && !isSuperAdmin)) {
      return (
        <button
          key={item.name}
          onClick={() => handleDisabledClick(item.name)}
          className={clsx(
            'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium w-full text-left transition-colors',
            'opacity-50 cursor-not-allowed text-muted-foreground'
          )}
        >
          <Wrench className="h-5 w-5 text-orange-500" />
          <span className="line-through">{item.name}</span>
        </button>
      );
    }

    return (
      <Link
        key={item.name}
        href={item.href}
        onClick={closeMobileMenu}
        className={clsx(
          'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
          isActive
            ? 'bg-primary text-primary-foreground'
            : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
        )}
      >
        <Icon className="h-5 w-5" />
        {item.name}
      </Link>
    );
  };

  // Build dynamic navigation from enabled modules
  // Note: Time Tracking is excluded from sidebar - accessed via project tabs instead
  const moduleNavigation = (enabledModules || [])
    .filter((m) => m.route && m.key !== 'time-tracking')
    .map((module) => ({
      name: module.name,
      href: module.route!,
      icon: iconMap[module.icon] || Box,
      moduleKey: module.key,
    }));

  // Sidebar content - shared between mobile and desktop
  const SidebarContent = () => (
    <>
      <div className="p-4 lg:p-6">
        <h1 className="text-xl lg:text-2xl font-bold text-primary">
          {tenantInfo?.name || 'Kameleon'}
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          {t('labels.workspace') || 'Espacio de trabajo'}
        </p>
        <p className="text-xs text-muted-foreground">
          {typeof window !== 'undefined' ? window.location.host : 'localhost:3000'}
        </p>
      </div>

      <nav className="flex-1 px-3 lg:px-4 overflow-y-auto scroll-smooth-touch">
        {/* Base Navigation */}
        <div className="space-y-1">
          {baseNavigation
            .filter((item) => {
              // Members link only visible to admins
              if (item.href === '/members') return isAdmin;
              return true;
            })
            .map((item) => {
              const isActive = pathname === item.href;
              const isDisabled = item.moduleKey ? isModuleDisabled(item.moduleKey) : false;
              return renderNavItem(item, isActive, isDisabled);
            })}
        </div>

        {/* Module Navigation */}
        {moduleNavigation.length > 0 && (
          <div className="mt-6">
            <p className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              {t('nav.modules')}
            </p>
            <div className="space-y-1">
              {moduleNavigation.map((item) => {
                const isActive = pathname.startsWith(item.href);
                const isDisabled = isModuleDisabled(item.moduleKey);
                return renderNavItem(item, isActive, isDisabled);
              })}
            </div>
          </div>
        )}

        {/* Settings Navigation - Admin only */}
        {isAdmin && (
          <div className="mt-6">
            <p className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              {t('nav.settings')}
            </p>
            <div className="space-y-1">
              {settingsNavigation.map((item) => {
                const isActive = pathname === item.href;
                const isDisabled = item.moduleKey ? isModuleDisabled(item.moduleKey) : false;
                return renderNavItem(item, isActive, isDisabled);
              })}
            </div>
          </div>
        )}

        {/* SuperAdmin Link (only visible to SuperAdmins) */}
        {isSuperAdmin && (
          <div className="mt-4">
            <Link
              href="/superadmin"
              onClick={closeMobileMenu}
              className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium bg-gradient-to-r from-amber-500/10 to-orange-500/10 text-amber-600 dark:text-amber-400 hover:from-amber-500/20 hover:to-orange-500/20 transition-colors"
            >
              <Crown className="h-5 w-5" />
              SuperAdmin Panel
            </Link>
          </div>
        )}
      </nav>

      <div className="p-3 lg:p-4 border-t">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground w-full"
        >
          <LogOut className="h-5 w-5" />
          {t('nav.logout')}
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen-safe flex flex-col">
      {/* Maintenance Banner */}
      {platformMaintenance && (
        <div
          className={clsx(
            'px-4 py-2 text-sm flex items-center justify-center gap-2',
            isSuperAdmin
              ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-200'
              : 'bg-orange-500 text-white'
          )}
        >
          <AlertTriangle className="h-4 w-4" />
          {isSuperAdmin ? (
            <span>
              <strong>{t('maintenance.adminBanner') || 'Maintenance mode is active.'}</strong>{' '}
              <Link href="/superadmin/settings" className="underline hover:no-underline">
                {t('maintenance.disableLink') || 'Disable in settings'}
              </Link>
            </span>
          ) : (
            <span>
              {maintenanceMessage ||
                t('maintenance.userBanner') ||
                'Platform is under maintenance.'}
            </span>
          )}
        </div>
      )}

      <div className="flex-1 flex">
        {/* Mobile Menu Backdrop */}
        {isMobileMenuOpen && (
          <div
            className="mobile-menu-backdrop animate-fade-in"
            onClick={closeMobileMenu}
            aria-hidden="true"
          />
        )}

        {/* Mobile Sidebar Drawer */}
        <aside
          className={clsx(
            'mobile-nav flex flex-col',
            isMobileMenuOpen ? 'open animate-slide-in-left' : 'closed'
          )}
          aria-label="Mobile navigation"
        >
          {/* Close button for mobile */}
          <div className="absolute top-4 right-4">
            <button
              onClick={closeMobileMenu}
              className="p-2 rounded-md hover:bg-accent transition-colors"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <SidebarContent />
        </aside>

        {/* Desktop Sidebar - fixed on left */}
        <aside className="hidden lg:flex w-64 bg-card border-r flex-col fixed inset-y-0 left-0 z-30">
          <SidebarContent />
        </aside>

        {/* Main Content - offset by sidebar width on desktop */}
        <div className="flex-1 flex flex-col h-screen max-h-screen lg:ml-64">
          {/* Fixed header - always visible */}
          <header className="bg-card border-b px-4 lg:px-8 py-3 lg:py-4 fixed top-0 right-0 left-0 lg:left-64 z-20">
            <div className="flex items-center justify-between gap-4">
              {/* Mobile hamburger + workspace name */}
              <div className="flex items-center gap-3">
                {/* Hamburger Menu Button - visible on mobile only */}
                <button
                  onClick={toggleMobileMenu}
                  className="hamburger-btn"
                  aria-label="Toggle navigation menu"
                  aria-expanded={isMobileMenuOpen}
                >
                  <Menu className="h-5 w-5" />
                </button>

                <div className="min-w-0">
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {t('labels.workspace')}
                  </p>
                  <p className="text-sm sm:text-lg font-semibold truncate">
                    {tenantInfo?.name || 'Kameleon'}
                  </p>
                </div>
              </div>

              {/* Right side actions */}
              <div className="flex items-center gap-2 sm:gap-4">
                {/* Language Switcher */}
                <LanguageSwitcher />

                {/* User Profile Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                    className="flex items-center gap-2 px-2 sm:px-3 py-2 rounded-md hover:bg-accent transition-colors"
                  >
                    <div className="h-8 w-8 bg-primary/10 rounded-full flex items-center justify-center">
                      <User className="h-4 w-4 text-primary" />
                    </div>
                    <span className="text-sm font-medium hidden sm:inline">
                      {isAuthLoading ? (
                        <span className="inline-block w-16 h-4 bg-muted animate-pulse rounded" />
                      ) : (
                        user?.name || 'User'
                      )}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform hidden sm:block ${isProfileOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {isProfileOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setIsProfileOpen(false)} />
                      <div className="absolute right-0 mt-2 w-56 bg-card border rounded-md shadow-lg z-20 py-1">
                        <div className="px-4 py-3 border-b">
                          <p className="text-sm font-medium truncate">{user?.name}</p>
                          <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                        </div>
                        <Link
                          href="/profile/preferences"
                          onClick={() => setIsProfileOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-accent"
                        >
                          <Sliders className="h-4 w-4" />
                          {t('nav.preferences')}
                        </Link>
                        <Link
                          href="/profile/security"
                          onClick={() => setIsProfileOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-accent"
                        >
                          <Shield className="h-4 w-4" />
                          {t('nav.security')}
                        </Link>
                        <button
                          onClick={() => {
                            setIsProfileOpen(false);
                            handleLogout();
                          }}
                          className="flex items-center gap-2 w-full px-4 py-2 text-sm hover:bg-accent text-destructive"
                        >
                          <LogOut className="h-4 w-4" />
                          {t('nav.logout')}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </header>

          {/* Main content with top padding to offset fixed header */}
          <main className="flex-1 h-0 overflow-auto bg-background pt-14 lg:pt-16">{children}</main>
        </div>
      </div>
    </div>
  );
}
