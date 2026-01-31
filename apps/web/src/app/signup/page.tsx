/**
 * Signup Page
 *
 * Create new tenant and admin account.
 */

'use client';

import { useState } from 'react';
// import { useRouter } from 'next/navigation'; // Removed - unused
import Link from 'next/link';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';

export default function SignupPage() {
  // Router removed - using window.location.href for subdomain redirect
  const [formData, setFormData] = useState({
    apiKey: '', // Required for tenant creation - admin provides this
    slug: '',
    name: '',
    adminEmail: '',
    adminName: '',
    adminPassword: '',
  });

  const createTenant = trpc.tenant.create.useMutation({
    onSuccess: (data) => {
      toast.success('Tenant created successfully!');
      toast.info(`Access at: ${data.message}`);
      // Redirect to tenant subdomain login
      setTimeout(() => {
        window.location.href = `http://${formData.slug}.localhost:3000/login`;
      }, 2000);
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to create tenant');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createTenant.mutate(formData);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Create Your Organization</h1>
          <p className="text-muted-foreground">
            Get started with your multi-tenant workspace
          </p>
        </div>

        <div className="bg-card border rounded-lg p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="apiKey"
                className="block text-sm font-medium mb-2"
              >
                API Key <span className="text-muted-foreground">(Admin only)</span>
              </label>
              <input
                id="apiKey"
                type="password"
                required
                value={formData.apiKey}
                onChange={(e) =>
                  setFormData({ ...formData, apiKey: e.target.value })
                }
                className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Enter tenant creation API key"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Contact your administrator for this key
              </p>
            </div>
            <div>
              <label
                htmlFor="slug"
                className="block text-sm font-medium mb-2"
              >
                Organization Slug
              </label>
              <input
                id="slug"
                type="text"
                required
                pattern="[a-z0-9][a-z0-9-]{0,61}[a-z0-9]"
                value={formData.slug}
                onChange={(e) =>
                  setFormData({ ...formData, slug: e.target.value })
                }
                className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="acme-corp"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Your subdomain: {formData.slug || 'your-slug'}.kameleon.dev
              </p>
            </div>

            <div>
              <label
                htmlFor="name"
                className="block text-sm font-medium mb-2"
              >
                Organization Name
              </label>
              <input
                id="name"
                type="text"
                required
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Acme Corporation"
              />
            </div>

            <div>
              <label
                htmlFor="adminEmail"
                className="block text-sm font-medium mb-2"
              >
                Admin Email
              </label>
              <input
                id="adminEmail"
                type="email"
                required
                value={formData.adminEmail}
                onChange={(e) =>
                  setFormData({ ...formData, adminEmail: e.target.value })
                }
                className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="admin@acme.com"
              />
            </div>

            <div>
              <label
                htmlFor="adminName"
                className="block text-sm font-medium mb-2"
              >
                Admin Name
              </label>
              <input
                id="adminName"
                type="text"
                required
                value={formData.adminName}
                onChange={(e) =>
                  setFormData({ ...formData, adminName: e.target.value })
                }
                className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="John Doe"
              />
            </div>

            <div>
              <label
                htmlFor="adminPassword"
                className="block text-sm font-medium mb-2"
              >
                Password
              </label>
              <input
                id="adminPassword"
                type="password"
                required
                minLength={8}
                value={formData.adminPassword}
                onChange={(e) =>
                  setFormData({ ...formData, adminPassword: e.target.value })
                }
                className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={createTenant.isPending}
              className="w-full py-2 px-4 bg-primary text-primary-foreground rounded-md font-medium hover:bg-primary/90 disabled:opacity-50"
            >
              {createTenant.isPending ? 'Creating...' : 'Create Organization'}
            </button>
          </form>

          <p className="text-center text-sm text-muted-foreground mt-4">
            Already have an account?{' '}
            <Link href="/login" className="text-primary hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
