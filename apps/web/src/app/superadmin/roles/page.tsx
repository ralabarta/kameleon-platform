'use client';

/**
 * SuperAdmin - Global Roles & Permissions Management
 *
 * Tabs:
 * 1. Permissions Catalog - View all platform permissions
 * 2. Roles Management - CRUD roles per tenant
 * 3. Groups Management - CRUD user groups per tenant
 */

import { useState } from 'react';
import { UserCog, Shield, RefreshCw, Building2, Users, ChevronDown, ChevronUp, UsersRound } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import RolesManagement from '@/components/superadmin/roles-management';
import GroupsManagement from '@/components/superadmin/groups-management';

type TabKey = 'permissions' | 'roles' | 'groups';

export default function SuperAdminRolesPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('permissions');
  const [selectedModule, setSelectedModule] = useState<string>('all');
  const [expandedPermission, setExpandedPermission] = useState<string | null>(null);

  // Query all permissions from catalog
  const { data: permissions, isLoading } = trpc.superadmin.listAllPermissions.useQuery();

  // Query permission usage statistics
  const { data: stats } = trpc.superadmin.getPermissionStats.useQuery();

  // Group permissions by module
  const permissionsByModule = permissions?.reduce((acc, perm) => {
    if (!acc[perm.module]) {
      acc[perm.module] = [];
    }
    acc[perm.module].push(perm);
    return acc;
  }, {} as Record<string, typeof permissions>);

  const modules = permissionsByModule ? Object.keys(permissionsByModule) : [];

  const filteredPermissions = selectedModule === 'all'
    ? permissions
    : permissionsByModule?.[selectedModule];

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <UserCog className="h-6 w-6 sm:h-8 sm:w-8 text-primary" />
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">Roles & Permissions</h1>
            <p className="text-sm text-muted-foreground">
              Manage permissions catalog, roles, and user groups
            </p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid md:grid-cols-4 gap-6 mb-6">
        <div className="bg-card border rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Permissions</p>
              <p className="text-3xl font-bold">{permissions?.length || 0}</p>
            </div>
            <Shield className="h-12 w-12 text-primary/20" />
          </div>
        </div>

        <div className="bg-card border rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Modules</p>
              <p className="text-3xl font-bold">{modules.length}</p>
            </div>
            <Building2 className="h-12 w-12 text-primary/20" />
          </div>
        </div>

        <div className="bg-card border rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Roles</p>
              <p className="text-3xl font-bold">{stats?.totalRoles || 0}</p>
            </div>
            <UserCog className="h-12 w-12 text-primary/20" />
          </div>
        </div>

        <div className="bg-card border rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Active Tenants</p>
              <p className="text-3xl font-bold">{stats?.tenantsWithRoles || 0}</p>
            </div>
            <Users className="h-12 w-12 text-primary/20" />
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-card border rounded-lg">
        <div className="flex border-b">
          <button
            onClick={() => setActiveTab('permissions')}
            className={`flex-1 px-6 py-4 flex items-center justify-center gap-2 transition-colors ${
              activeTab === 'permissions'
                ? 'bg-primary/10 text-primary border-b-2 border-primary'
                : 'hover:bg-muted/50'
            }`}
          >
            <Shield className="h-5 w-5" />
            <span className="font-medium">Permissions Catalog</span>
          </button>
          <button
            onClick={() => setActiveTab('groups')}
            className={`flex-1 px-6 py-4 flex items-center justify-center gap-2 transition-colors ${
              activeTab === 'groups'
                ? 'bg-primary/10 text-primary border-b-2 border-primary'
                : 'hover:bg-muted/50'
            }`}
          >
            <UsersRound className="h-5 w-5" />
            <span className="font-medium">User Groups</span>
          </button>
          <button
            onClick={() => setActiveTab('roles')}
            className={`flex-1 px-6 py-4 flex items-center justify-center gap-2 transition-colors ${
              activeTab === 'roles'
                ? 'bg-primary/10 text-primary border-b-2 border-primary'
                : 'hover:bg-muted/50'
            }`}
          >
            <UserCog className="h-5 w-5" />
            <span className="font-medium">Roles Management</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === 'permissions' && (
            <div>
              {/* Module Filter */}
              <div className="flex items-center gap-2 mb-4">
                <label className="text-sm font-medium">Filter by Module:</label>
                <select
                  value={selectedModule}
                  onChange={(e) => setSelectedModule(e.target.value)}
                  className="px-3 py-2 border rounded-md bg-background"
                >
                  <option value="all">All Modules</option>
                  {modules.map((module) => (
                    <option key={module} value={module}>
                      {module}
                    </option>
                  ))}
                </select>
              </div>

              {/* Permissions List */}
              <div className="divide-y border rounded-lg">
                {isLoading ? (
                  <div className="px-4 py-8 text-center text-muted-foreground">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2" />
                    Loading permissions...
                  </div>
                ) : filteredPermissions?.length === 0 ? (
                  <div className="px-4 py-8 text-center text-muted-foreground">
                    No permissions found
                  </div>
                ) : (
                  filteredPermissions?.map((permission) => {
                    const isExpanded = expandedPermission === permission.id;
                    const usageStats = stats?.permissionUsage?.find((u) => u.permissionKey === permission.key);

                    return (
                      <div key={permission.id} className="px-4 py-4 hover:bg-muted/30">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <code className="text-sm font-mono font-medium text-primary">
                                {permission.key}
                              </code>
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                                {permission.module}
                              </span>
                            </div>
                            <p className="text-sm text-muted-foreground mb-2">
                              {permission.description}
                            </p>
                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <span>Supported scopes:</span>
                                <span className="font-medium">{permission.scopeSupport.join(', ')}</span>
                              </div>
                              {usageStats && (
                                <div className="flex items-center gap-1">
                                  <span>Used in:</span>
                                  <span className="font-medium">{usageStats.roleCount} roles</span>
                                </div>
                              )}
                            </div>

                            {isExpanded && usageStats && usageStats.tenantUsage.length > 0 && (
                              <div className="mt-3 p-3 bg-muted/50 rounded-lg">
                                <p className="text-xs font-medium text-muted-foreground mb-2">
                                  Usage across tenants:
                                </p>
                                <div className="grid md:grid-cols-2 gap-2">
                                  {usageStats.tenantUsage.map((usage) => (
                                    <div key={usage.tenantId} className="flex items-center justify-between text-xs">
                                      <span>{usage.tenantName}</span>
                                      <span className="text-muted-foreground">{usage.roleCount} roles</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>

                          {usageStats && (
                            <button
                              onClick={() => setExpandedPermission(isExpanded ? null : permission.id)}
                              className="ml-4 p-2 hover:bg-muted rounded-md"
                            >
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Info Box */}
              <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg">
                <p className="text-sm text-blue-900 dark:text-blue-100">
                  <strong>Note:</strong> This catalog shows all available permissions in the platform.
                  Individual tenant admins can create roles and assign these permissions within their tenants.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'roles' && <RolesManagement />}

          {activeTab === 'groups' && <GroupsManagement />}
        </div>
      </div>
    </div>
  );
}
