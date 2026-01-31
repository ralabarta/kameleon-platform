'use client';

import { useAuth } from '@/lib/auth/useAuth';
import { AppShell } from '@/components/layout/app-shell';
import { SuperAdminShell } from '@/components/layout/superadmin-shell';
import { Shield } from 'lucide-react';

interface ProfileShellProps {
  children: React.ReactNode;
}

export function ProfileShell({ children }: ProfileShellProps) {
  const { user, isLoading } = useAuth();

  // Show loading state while user data is being fetched
  // This prevents a flash of the wrong shell during page reload
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Shield className="h-12 w-12 text-primary animate-pulse mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (user?.isSuperAdmin) {
    return <SuperAdminShell>{children}</SuperAdminShell>;
  }

  return <AppShell>{children}</AppShell>;
}
