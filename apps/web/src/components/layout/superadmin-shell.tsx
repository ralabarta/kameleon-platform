'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  Settings,
  LogOut,
  ArrowLeft,
  Shield,
  Boxes,
  User,
  ChevronDown,
  Sliders,
  Users,
  FileText,
  UserCog,
  Database,
  Menu,
  X,
  PanelLeftClose,
  PanelLeft,
} from 'lucide-react';
import clsx from 'clsx';
import { LanguageSwitcher } from '@/components/language-switcher';
import { useAuth } from '@/lib/auth/useAuth';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { useMobileNav } from '@/hooks/use-mobile-nav';

interface SuperAdminShellProps {
  children: React.ReactNode;
}

// Navigation items with translation keys
const navigationItems = [
  { key: 'dashboard', href: '/superadmin', icon: LayoutDashboard },
  { key: 'tenants', href: '/superadmin/tenants', icon: Building2 },
  { key: 'users', href: '/superadmin/users', icon: Users },
  { key: 'rolesPermissions', href: '/superadmin/roles', icon: UserCog },
  { key: 'plans', href: '/superadmin/plans', icon: CreditCard },
  { key: 'modules', href: '/superadmin/modules', icon: Boxes },
  { key: 'masterData', href: '/superadmin/masterdata', icon: Database },
  { key: 'logs', href: '/superadmin/logs', icon: FileText },
  { key: 'settings', href: '/superadmin/settings', icon: Settings },
];

export function SuperAdminShell({ children }: SuperAdminShellProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const t = useTranslations('superadmin');
  const { isOpen: isMobileMenuOpen, toggle: toggleMobileMenu, close: closeMobileMenu } = useMobileNav();

  // Load sidebar state from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('superadmin-sidebar-collapsed');
    if (stored !== null) {
      setIsSidebarCollapsed(stored === 'true');
    }
  }, []);

  // Toggle sidebar collapse
  const toggleSidebar = () => {
    const newState = !isSidebarCollapsed;
    setIsSidebarCollapsed(newState);
    localStorage.setItem('superadmin-sidebar-collapsed', String(newState));
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast.success(t('nav.logout'));
    } catch (error: any) {
      toast.error('Logout failed');
    }
  };

  // Sidebar content - shared between mobile and desktop
  const SidebarContent = ({ showToggle = false }: { showToggle?: boolean }) => (
    <>
      <div className={clsx("p-4 lg:p-6", isSidebarCollapsed && showToggle && "p-3 lg:p-4")}>
        <div className="flex items-center justify-between">
          {/* When collapsed, make the whole header clickable to expand */}
          {isSidebarCollapsed && showToggle ? (
            <button
              onClick={toggleSidebar}
              className="flex flex-col items-center gap-2 w-full p-2 rounded-md hover:bg-accent transition-colors group"
              title="Expand sidebar"
            >
              <Shield className="h-6 w-6 text-primary" />
              <PanelLeft className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
            </button>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 lg:h-6 lg:w-6 text-primary flex-shrink-0" />
                <h1 className="text-lg lg:text-xl font-bold text-primary">SuperAdmin</h1>
              </div>
              {showToggle && (
                <button
                  onClick={toggleSidebar}
                  className="p-1.5 rounded-md hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
                  title="Collapse sidebar"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              )}
            </>
          )}
        </div>
        {(!isSidebarCollapsed || !showToggle) && (
          <p className="text-xs text-muted-foreground mt-1">{t('nav.platformManagement')}</p>
        )}
      </div>

      <nav className={clsx("flex-1 overflow-y-auto scroll-smooth-touch", isSidebarCollapsed && showToggle ? "px-2" : "px-3 lg:px-4")}>
        <div className="space-y-1">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/superadmin'
                ? pathname === '/superadmin'
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.key}
                href={item.href}
                onClick={closeMobileMenu}
                className={clsx(
                  'flex items-center gap-3 py-2 rounded-md text-sm font-medium transition-colors',
                  isSidebarCollapsed && showToggle ? 'px-2 justify-center' : 'px-3',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                )}
                title={isSidebarCollapsed && showToggle ? t(`nav.${item.key}`) : undefined}
              >
                <Icon className="h-5 w-5 flex-shrink-0" />
                {(!isSidebarCollapsed || !showToggle) && t(`nav.${item.key}`)}
              </Link>
            );
          })}
        </div>

        {/* Return to Dashboard - only show if user has tenant memberships */}
        {user?.memberships && user.memberships.length > 0 && (
          <div className={clsx("mt-8 pt-4 border-t", isSidebarCollapsed && showToggle && "mt-4")}>
            <Link
              href="/dashboard"
              onClick={closeMobileMenu}
              className={clsx(
                "flex items-center gap-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                isSidebarCollapsed && showToggle ? "px-2 justify-center" : "px-3"
              )}
              title={isSidebarCollapsed && showToggle ? t('nav.backToDashboard') : undefined}
            >
              <ArrowLeft className="h-5 w-5 flex-shrink-0" />
              {(!isSidebarCollapsed || !showToggle) && t('nav.backToDashboard')}
            </Link>
          </div>
        )}
      </nav>

      <div className={clsx("border-t", isSidebarCollapsed && showToggle ? "p-2" : "p-3 lg:p-4")}>
        {(!isSidebarCollapsed || !showToggle) && (
          <div className="mb-3 px-3">
            <p className="text-sm font-medium truncate">{user?.name}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
          </div>
        )}
        <button
          onClick={handleLogout}
          className={clsx(
            "flex items-center gap-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground w-full",
            isSidebarCollapsed && showToggle ? "px-2 justify-center" : "px-3"
          )}
          title={isSidebarCollapsed && showToggle ? t('nav.logout') : undefined}
        >
          <LogOut className="h-5 w-5 flex-shrink-0" />
          {(!isSidebarCollapsed || !showToggle) && t('nav.logout')}
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen-safe flex">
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
        <SidebarContent showToggle={false} />
      </aside>

      {/* Desktop Sidebar - fixed on left */}
      <aside 
        className={clsx(
          "hidden lg:flex bg-card border-r flex-col fixed inset-y-0 left-0 z-30 transition-all duration-300",
          isSidebarCollapsed ? "w-16" : "w-64"
        )}
      >
        <SidebarContent showToggle={true} />
      </aside>

      {/* Main Content - offset by sidebar width on desktop */}
      <div className={clsx(
        "flex-1 flex flex-col min-h-screen transition-all duration-300",
        isSidebarCollapsed ? "lg:ml-16" : "lg:ml-64"
      )}>
        {/* Fixed header - always visible */}
        <header className={clsx(
          "bg-card border-b px-4 lg:px-8 py-3 lg:py-4 fixed top-0 right-0 left-0 z-20 transition-all duration-300",
          isSidebarCollapsed ? "lg:left-16" : "lg:left-64"
        )}>
          <div className="flex items-center justify-between gap-4">
            {/* Mobile hamburger + title */}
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
                <p className="text-xs sm:text-sm text-muted-foreground">Kameleon Platform</p>
                <p className="text-sm sm:text-lg font-semibold truncate">{t('nav.globalAdministration')}</p>
              </div>
            </div>

            {/* Right side actions */}
            <div className="flex items-center gap-2 sm:gap-4">
              <LanguageSwitcher />
              <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                <Shield className="h-3 w-3 mr-1" />
                SuperAdmin
              </span>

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
                    {user?.name || 'User'}
                  </span>
                  <ChevronDown className={`h-4 w-4 transition-transform hidden sm:block ${isProfileOpen ? 'rotate-180' : ''}`} />
                </button>

                {isProfileOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setIsProfileOpen(false)}
                    />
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
                        Preferences
                      </Link>
                      <Link
                        href="/profile/security"
                        onClick={() => setIsProfileOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-accent"
                      >
                        <Shield className="h-4 w-4" />
                        Security
                      </Link>
                      <button
                        onClick={() => {
                          setIsProfileOpen(false);
                          handleLogout();
                        }}
                        className="flex items-center gap-2 w-full px-4 py-2 text-sm hover:bg-accent text-destructive"
                      >
                        <LogOut className="h-4 w-4" />
                        Log out
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Main content with top padding to offset fixed header */}
        <main className="flex-1 bg-background pt-14 lg:pt-16">{children}</main>
      </div>
    </div>
  );
}
