/**
 * Role Dialog Component
 *
 * Create or edit a role with permission assignment.
 */

'use client';

import { useState, useEffect } from 'react';
import { trpc } from '@/lib/trpc';
import { PermissionSelector } from './permission-selector';
import { X } from 'lucide-react';

interface Permission {
  id: string;
  key: string;
  description: string;
  module: string;
  scopeSupport: string[];
}

interface RolePermission {
  id: string;
  key: string;
  scope: string;
}

interface Role {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissions: RolePermission[];
}

interface RoleDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  role?: Role;
  permissions: Permission[];
}

export function RoleDialog({
  open,
  onClose,
  onSuccess,
  role,
  permissions,
}: RoleDialogProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<
    { permissionId: string; scope: 'all' | 'own' | 'team' }[]
  >([]);
  const [error, setError] = useState<string | null>(null);

  const isEditing = !!role;

  // Reset form when dialog opens/closes or role changes
  useEffect(() => {
    if (open) {
      if (role) {
        setName(role.name);
        setDescription(role.description || '');
        setSelectedPermissions(
          role.permissions.map((p) => {
            const fullPerm = permissions.find((fp) => fp.key === p.key);
            return {
              permissionId: fullPerm?.id || p.id,
              scope: p.scope as 'all' | 'own' | 'team',
            };
          })
        );
      } else {
        setName('');
        setDescription('');
        setSelectedPermissions([]);
      }
      setError(null);
    }
  }, [open, role, permissions]);

  const createRole = trpc.rbac.createRole.useMutation({
    onError: (err) => setError(err.message),
  });

  const updateRole = trpc.rbac.updateRole.useMutation({
    onError: (err) => setError(err.message),
  });

  const assignPermissions = trpc.rbac.assignPermissions.useMutation({
    onError: (err) => setError(err.message),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      let roleId: string;

      if (isEditing) {
        await updateRole.mutateAsync({
          roleId: role.id,
          name,
          description: description || undefined,
        });
        roleId = role.id;
      } else {
        const newRole = await createRole.mutateAsync({
          name,
          description: description || undefined,
        });
        roleId = newRole.id;
      }

      // Assign permissions if any selected
      if (selectedPermissions.length > 0) {
        await assignPermissions.mutateAsync({
          roleId,
          permissions: selectedPermissions,
        });
      } else if (isEditing) {
        // Clear permissions if editing and none selected
        await assignPermissions.mutateAsync({
          roleId,
          permissions: [],
        });
      }

      onSuccess();
    } catch (err) {
      // Error already handled by mutation onError
    }
  };

  const handlePermissionToggle = (permissionId: string, scope: 'all' | 'own' | 'team') => {
    setSelectedPermissions((prev) => {
      const existing = prev.find((p) => p.permissionId === permissionId);
      if (existing) {
        // Remove if same scope, update if different
        if (existing.scope === scope) {
          return prev.filter((p) => p.permissionId !== permissionId);
        }
        return prev.map((p) =>
          p.permissionId === permissionId ? { ...p, scope } : p
        );
      }
      return [...prev, { permissionId, scope }];
    });
  };

  const isLoading = createRole.isPending || updateRole.isPending || assignPermissions.isPending;

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50" 
        onClick={onClose}
      />

      {/* Dialog */}
      <div className="relative bg-background rounded-lg shadow-lg w-full max-w-2xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">
            {isEditing ? 'Edit Role' : 'Create Role'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-muted rounded-md"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4 overflow-y-auto max-h-[calc(90vh-120px)]">
          {error && (
            <div className="p-3 bg-destructive/10 text-destructive rounded-md text-sm">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium">Role Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Project Manager"
              required
              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What can users with this role do?"
              rows={2}
              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary resize-none"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Permissions</label>
            <PermissionSelector
              permissions={permissions}
              selectedPermissions={selectedPermissions}
              onToggle={handlePermissionToggle}
            />
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border rounded-md hover:bg-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || !name}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
            >
              {isLoading ? 'Saving...' : isEditing ? 'Update Role' : 'Create Role'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
