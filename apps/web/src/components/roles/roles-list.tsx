/**
 * Roles List Component
 *
 * Displays a list of roles with their permissions.
 */

'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Shield, Pencil, Trash2, ChevronDown, ChevronUp } from 'lucide-react';

interface Permission {
  id: string;
  key: string;
  description: string;
  module: string;
  scope: string;
}

interface Role {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissions: Permission[];
}

interface RolesListProps {
  roles: Role[];
  onEdit: (roleId: string) => void;
  onUpdate: () => void;
}

export function RolesList({ roles, onEdit, onUpdate }: RolesListProps) {
  const [expandedRoleId, setExpandedRoleId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const deleteRole = trpc.rbac.deleteRole.useMutation({
    onSuccess: () => {
      setDeleteConfirmId(null);
      onUpdate();
    },
  });

  const handleToggleExpand = (roleId: string) => {
    setExpandedRoleId(expandedRoleId === roleId ? null : roleId);
  };

  const handleDelete = async (roleId: string) => {
    await deleteRole.mutateAsync({ roleId });
  };

  if (roles.length === 0) {
    return (
      <div className="text-center py-12 bg-muted/30 rounded-lg">
        <Shield className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">No roles defined</h3>
        <p className="text-muted-foreground">
          Create a role to control what members can do in your organization.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {roles.map((role) => (
        <div
          key={role.id}
          className="border rounded-lg bg-card overflow-hidden"
        >
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              <Shield className={`h-5 w-5 ${role.isSystem ? 'text-blue-500' : 'text-muted-foreground'}`} />
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold">{role.name}</h3>
                  {role.isSystem && (
                    <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full">
                      System
                    </span>
                  )}
                </div>
                {role.description && (
                  <p className="text-sm text-muted-foreground">{role.description}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleToggleExpand(role.id)}
                className="p-2 hover:bg-muted rounded-md text-muted-foreground"
                title="View permissions"
              >
                {expandedRoleId === role.id ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>

              {!role.isSystem && (
                <>
                  <button
                    onClick={() => onEdit(role.id)}
                    className="p-2 hover:bg-muted rounded-md text-muted-foreground"
                    title="Edit role"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>

                  {deleteConfirmId === role.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleDelete(role.id)}
                        disabled={deleteRole.isPending}
                        className="px-3 py-1 bg-destructive text-destructive-foreground text-sm rounded-md hover:bg-destructive/90"
                      >
                        {deleteRole.isPending ? 'Deleting...' : 'Confirm'}
                      </button>
                      <button
                        onClick={() => setDeleteConfirmId(null)}
                        className="px-3 py-1 border text-sm rounded-md hover:bg-muted"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setDeleteConfirmId(role.id)}
                      className="p-2 hover:bg-destructive/10 rounded-md text-destructive"
                      title="Delete role"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {expandedRoleId === role.id && (
            <div className="border-t px-4 py-3 bg-muted/30">
              <h4 className="text-sm font-medium mb-2">
                Permissions ({role.permissions.length})
              </h4>
              {role.permissions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No permissions assigned</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {role.permissions.map((perm) => (
                    <div
                      key={perm.id}
                      className="text-xs px-2 py-1 bg-background border rounded-md"
                      title={perm.description}
                    >
                      <span className="text-muted-foreground">{perm.module}.</span>
                      {perm.key.replace(`${perm.module}.`, '')}
                      <span className="ml-1 text-muted-foreground">({perm.scope})</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
