/**
 * Landing Page
 *
 * Public landing page with signup/login options.
 * Redirects authenticated users to their dashboard.
 */

'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/useAuth';

export default function HomePage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  // Redirect authenticated users to their appropriate dashboard
  useEffect(() => {
    if (!isLoading && user) {
      const destination = user.isSuperAdmin ? '/superadmin' : '/dashboard';
      console.log('🏠 Landing page: Redirecting authenticated user to:', destination);
      router.push(destination);
    }
  }, [user, isLoading, router]);

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Don't render landing page if user is authenticated (will redirect)
  if (user) {
    return null;
  }

  return (
    <div className="min-h-screen-safe flex flex-col">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-3 sm:py-4 flex justify-between items-center">
          <h1 className="text-xl sm:text-2xl font-bold text-primary">Kameleon Platform</h1>
          <div className="flex gap-2 sm:gap-4">
            <Link
              href="/login"
              className="px-3 sm:px-4 py-2 text-sm font-medium hover:text-primary touch-target-auto"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="px-3 sm:px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
            >
              Sign up
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex items-center justify-center">
        <div className="container mx-auto px-4 py-8 sm:py-12 lg:py-16 text-center">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 sm:mb-6">
            Build Your Next SaaS Product
          </h2>
          <p className="text-base sm:text-lg lg:text-xl text-muted-foreground mb-6 sm:mb-8 max-w-2xl mx-auto px-4">
            Multi-tenant platform with authentication, RBAC, and audit logging
            built-in. Focus on your features, not the boilerplate.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center px-4">
            <Link
              href="/signup"
              className="px-6 py-3 text-base sm:text-lg font-medium bg-primary text-primary-foreground rounded-md hover:bg-primary/90 w-full sm:w-auto"
            >
              Get Started Free
            </Link>
            <Link
              href="/login"
              className="px-6 py-3 text-base sm:text-lg font-medium border border-input rounded-md hover:bg-accent w-full sm:w-auto"
            >
              View Demo
            </Link>
          </div>

          {/* Feature Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8 mt-10 sm:mt-12 lg:mt-16 text-left">
            <div className="p-4 sm:p-6 border rounded-lg">
              <h3 className="text-lg sm:text-xl font-semibold mb-2">Multi-Tenant</h3>
              <p className="text-sm sm:text-base text-muted-foreground">
                Complete data isolation with subdomain-based tenant resolution.
              </p>
            </div>
            <div className="p-4 sm:p-6 border rounded-lg">
              <h3 className="text-lg sm:text-xl font-semibold mb-2">RBAC Built-in</h3>
              <p className="text-sm sm:text-base text-muted-foreground">
                Fine-grained role-based access control with permission scopes.
              </p>
            </div>
            <div className="p-4 sm:p-6 border rounded-lg">
              <h3 className="text-lg sm:text-xl font-semibold mb-2">Audit Trail</h3>
              <p className="text-sm sm:text-base text-muted-foreground">
                Complete audit logging of all user actions for compliance.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t py-6 sm:py-8">
        <div className="container mx-auto px-4 text-center text-xs sm:text-sm text-muted-foreground">
          2024 Kameleon Platform. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
