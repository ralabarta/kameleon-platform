'use client';

/**
 * Role Preview Component
 *
 * Shows what permissions a role has and what actions it allows.
 * Helps admins understand role capabilities before assigning.
 */

import React, { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Shield, Check, X, ChevronDown, ChevronUp, Info } from 'lucide-react';

interface RolePreviewProps {
  roleId: string;
  roleName: string;
}

interface PermissionGroup {
  module: string;
  permissions: Array<{
    key: string;
    name: string;
    description: string;
    hasPermission: boolean;
  }>;
}

export function RolePreview({ roleId, roleName }: RolePreviewProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const { data: roleData, isLoading } = trpc.rbac.getRole.useQuery(
    { roleId },
    { enabled: isExpanded }
  );

  const { data: allPermissions } = trpc.rbac.listPermissions.useQuery(
    undefined,
    { enabled: isExpanded }
  );

  // Group permissions by module
  const groupedPermissions: PermissionGroup[] = React.useMemo(() => {
    if (!allPermissions || !roleData) return [];

    const rolePermissionKeys = new Set(
      roleData.permissions?.map((p: any) => p.key) || []
    );

    const groups: Record<string, PermissionGroup> = {};

    allPermissions.forEach((perm: any) => {
      const moduleName = perm.key.split('.')[0] || 'platform';
      
      if (!groups[moduleName]) {
        groups[moduleName] = {
          module: moduleName,
          permissions: [],
        };
      }

      groups[moduleName].permissions.push({
        key: perm.key,
        name: formatPermissionName(perm.key),
        description: perm.description || '',
        hasPermission: rolePermissionKeys.has(perm.key),
      });
    });

    return Object.values(groups).sort((a, b) => a.module.localeCompare(b.module));
  }, [allPermissions, roleData]);

  // Calculate stats
  const totalPermissions = groupedPermissions.reduce(
    (sum, g) => sum + g.permissions.length,
    0
  );
  const grantedPermissions = groupedPermissions.reduce(
    (sum, g) => sum + g.permissions.filter((p) => p.hasPermission).length,
    0
  );

  return (
    <div className="border rounded-lg overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-4 hover:bg-accent/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <Shield className="h-5 w-5 text-primary" />
          <div className="text-left">
            <h3 className="font-medium">{roleName}</h3>
            <p className="text-sm text-muted-foreground">
              {isExpanded && !isLoading
                ? `${grantedPermissions} of ${totalPermissions} permissions`
                : 'Click to preview permissions'}
            </p>
          </div>
        </div>
        {isExpanded ? (
          <ChevronUp className="h-5 w-5 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-5 w-5 text-muted-foreground" />
        )}
      </button>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="border-t">
          {isLoading ? (
            <div className="p-4 text-center text-muted-foreground">
              Loading permissions...
            </div>
          ) : (
            <div className="divide-y">
              {groupedPermissions.map((group) => (
                <div key={group.module} className="p-4">
                  <h4 className="text-sm font-semibold uppercase text-muted-foreground mb-3">
                    {group.module}
                  </h4>
                  <div className="grid gap-2">
                    {group.permissions.map((perm) => (
                      <div
                        key={perm.key}
                        className={`flex items-start gap-3 p-2 rounded-md ${
                          perm.hasPermission
                            ? 'bg-green-50 dark:bg-green-950/20'
                            : 'bg-muted/30'
                        }`}
                      >
                        {perm.hasPermission ? (
                          <Check className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                        ) : (
                          <X className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-sm font-medium ${
                              perm.hasPermission ? 'text-green-700 dark:text-green-400' : 'text-muted-foreground'
                            }`}
                          >
                            {perm.name}
                          </p>
                          {perm.description && (
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {perm.description}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {groupedPermissions.length === 0 && (
                <div className="p-4 text-center text-muted-foreground">
                  <Info className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No permissions defined</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Format permission key to human readable name
 */
function formatPermissionName(key: string): string {
  const parts = key.split('.');
  if (parts.length < 3) return key;

  const [_module, resource, action] = parts;
  return `${capitalize(action)} ${capitalize(resource)}`;
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).replace(/_/g, ' ');
}

/**
 * Compact inline role preview for tables/lists
 */
export function RolePreviewBadge({ roleId, roleName }: RolePreviewProps) {
  const [showTooltip, setShowTooltip] = useState(false);

  const { data: roleData } = trpc.rbac.getRole.useQuery(
    { roleId },
    { enabled: showTooltip }
  );

  const permissionCount = roleData?.permissions?.length || 0;

  return (
    <div
      className="relative inline-flex"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <span className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium cursor-help">
        <Shield className="h-3 w-3" />
        {roleName}
      </span>

      {showTooltip && roleData && (
        <div className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 bg-popover border rounded-lg shadow-lg">
          <p className="font-medium mb-1">{roleName}</p>
          <p className="text-xs text-muted-foreground mb-2">
            {permissionCount} permission{permissionCount !== 1 ? 's' : ''}
          </p>
          <div className="text-xs space-y-1 max-h-32 overflow-y-auto">
            {roleData.permissions?.slice(0, 5).map((p: any) => (
              <div key={p.key} className="flex items-center gap-1">
                <Check className="h-3 w-3 text-green-600" />
                <span>{formatPermissionName(p.key)}</span>
              </div>
            ))}
            {permissionCount > 5 && (
              <p className="text-muted-foreground">
                +{permissionCount - 5} more...
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default RolePreview;
