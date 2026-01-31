/**
 * Permission Selector Component
 *
 * Multi-select component for choosing permissions with scope.
 */

'use client';

import { Check } from 'lucide-react';

interface Permission {
  id: string;
  key: string;
  description: string;
  module: string;
  scopeSupport: string[];
}

interface SelectedPermission {
  permissionId: string;
  scope: 'all' | 'own' | 'team';
}

interface PermissionSelectorProps {
  permissions: Permission[];
  selectedPermissions: SelectedPermission[];
  onToggle: (permissionId: string, scope: 'all' | 'own' | 'team') => void;
}

export function PermissionSelector({
  permissions,
  selectedPermissions,
  onToggle,
}: PermissionSelectorProps) {
  // Group permissions by module
  const groupedPermissions = permissions.reduce((acc, perm) => {
    if (!acc[perm.module]) {
      acc[perm.module] = [];
    }
    acc[perm.module].push(perm);
    return acc;
  }, {} as Record<string, Permission[]>);

  const isSelected = (permissionId: string) => {
    return selectedPermissions.some((p) => p.permissionId === permissionId);
  };

  const getSelectedScope = (permissionId: string) => {
    return selectedPermissions.find((p) => p.permissionId === permissionId)?.scope;
  };

  return (
    <div className="border rounded-md divide-y max-h-[300px] overflow-y-auto">
      {Object.entries(groupedPermissions).map(([module, perms]) => (
        <div key={module} className="p-3">
          <h4 className="text-sm font-medium capitalize mb-2 text-muted-foreground">
            {module}
          </h4>
          <div className="space-y-2">
            {perms.map((perm) => {
              const selected = isSelected(perm.id);
              const currentScope = getSelectedScope(perm.id);

              return (
                <div
                  key={perm.id}
                  className={`p-2 rounded-md border transition-colors ${
                    selected
                      ? 'border-primary bg-primary/5'
                      : 'border-transparent hover:border-muted-foreground/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">
                          {perm.key.replace(`${perm.module}.`, '')}
                        </span>
                        {selected && (
                          <Check className="h-4 w-4 text-primary" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {perm.description}
                      </p>
                    </div>

                    <div className="flex gap-1">
                      {perm.scopeSupport.includes('all') && (
                        <button
                          type="button"
                          onClick={() => onToggle(perm.id, 'all')}
                          className={`px-2 py-1 text-xs rounded ${
                            currentScope === 'all'
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted hover:bg-muted/80'
                          }`}
                        >
                          All
                        </button>
                      )}
                      {perm.scopeSupport.includes('own') && (
                        <button
                          type="button"
                          onClick={() => onToggle(perm.id, 'own')}
                          className={`px-2 py-1 text-xs rounded ${
                            currentScope === 'own'
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted hover:bg-muted/80'
                          }`}
                        >
                          Own
                        </button>
                      )}
                      {perm.scopeSupport.includes('team') && (
                        <button
                          type="button"
                          onClick={() => onToggle(perm.id, 'team')}
                          className={`px-2 py-1 text-xs rounded ${
                            currentScope === 'team'
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted hover:bg-muted/80'
                          }`}
                        >
                          Team
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {permissions.length === 0 && (
        <div className="p-4 text-center text-sm text-muted-foreground">
          No permissions available
        </div>
      )}
    </div>
  );
}
