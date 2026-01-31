/**
 * Roles Page
 *
 * Manage roles and permissions for the organization.
 */

'use client';

import { useState } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { trpc } from '@/lib/trpc';
import { RolesList } from '@/components/roles/roles-list';
import { RoleDialog } from '@/components/roles/role-dialog';
import { Shield } from 'lucide-react';

export default function RolesPage() {
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);

  const { data: roles, isLoading, refetch } = trpc.rbac.listRoles.useQuery();
  const { data: permissions } = trpc.rbac.listPermissions.useQuery();

  const handleEdit = (roleId: string) => {
    setEditingRoleId(roleId);
  };

  const handleCloseDialog = () => {
    setShowCreateDialog(false);
    setEditingRoleId(null);
  };

  const handleSuccess = () => {
    handleCloseDialog();
    refetch();
  };

  const editingRole = roles?.find((r) => r.id === editingRoleId);

  return (
    <AppShell>
      <div className="p-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">Roles & Permissions</h1>
            <p className="text-muted-foreground">
              Define roles and assign permissions to control access
            </p>
          </div>
          <button
            onClick={() => setShowCreateDialog(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
          >
            <Shield className="h-4 w-4" />
            Create Role
          </button>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading roles...</p>
          </div>
        ) : (
          <RolesList 
            roles={roles || []} 
            onEdit={handleEdit} 
            onUpdate={refetch} 
          />
        )}

        <RoleDialog
          open={showCreateDialog || !!editingRoleId}
          onClose={handleCloseDialog}
          onSuccess={handleSuccess}
          role={editingRole}
          permissions={permissions || []}
        />
      </div>
    </AppShell>
  );
}
