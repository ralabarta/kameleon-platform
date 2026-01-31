/**
 * SuperAdmin Layout
 *
 * Main layout for SuperAdmin pages.
 * Verifies SuperAdmin access and provides separate navigation.
 */

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Shield } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { SuperAdminShell } from '@/components/layout/superadmin-shell';

interface SuperAdminLayoutProps {
  children: React.ReactNode;
}

export default function SuperAdminLayout({ children }: SuperAdminLayoutProps) {
  const router = useRouter();

  // Check if user is SuperAdmin
  const { isLoading, error } = trpc.superadmin.getDashboard.useQuery(
    undefined,
    {
      retry: false,
      refetchOnWindowFocus: false,
    }
  );

  // Redirect if not SuperAdmin
  useEffect(() => {
    if (error) {
      toast.error('Access denied. SuperAdmin privileges required.');
      router.push('/dashboard');
    }
  }, [error, router]);

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Shield className="h-12 w-12 text-primary animate-pulse mx-auto mb-4" />
          <p className="text-muted-foreground">Verifying SuperAdmin access...</p>
        </div>
      </div>
    );
  }

  // Access denied
  if (error) {
    return null; // Will redirect in useEffect
  }

  return <SuperAdminShell>{children}</SuperAdminShell>;
}
