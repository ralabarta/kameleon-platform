'use client';

/**
 * Roles Management Component
 * 
 * Manages roles for a selected tenant:
 * - Tenant selector
 * - List roles with permissions
 * - Create/Edit/Delete roles
 * - Assign permissions to roles
 */

import { useState } from 'react';
import { 
  Building2, 
  Plus, 
  Edit, 
  Trash2, 
  Shield, 
  RefreshCw, 
  ChevronDown,
  ChevronUp,
  Users,
  Lock,
  Check,
  AlertTriangle
} from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';

interface Permission {
  id: string;
  key: string;
  description: string;
  module: string;
  scopeSupport: string[];
}

interface RolePermission {
  permissionId: string;
  scope: 'all' | 'own' | 'team';
  permission: Permission;
}

interface Role {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  rolePermissions: RolePermission[];
  _count: { memberships: number };
}

export default function RolesManagement() {
  const [selectedTenantId, setSelectedTenantId] = useState<string>('');
  const [expandedRoleId, setExpandedRoleId] = useState<string | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [editingPermissions, setEditingPermissions] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<Role | null>(null);
  
  // Form state
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<{ permissionId: string; scope: 'all' | 'own' | 'team' }[]>([]);

  // Queries
  const { data: tenantsData } = trpc.superadmin.getTenants.useQuery({ includeInactive: false });
  const tenants = tenantsData?.tenants || [];
  
  const { data: roles, isLoading: rolesLoading, refetch: refetchRoles } = trpc.superadmin.getTenantRolesWithPermissions.useQuery(
    { tenantId: selectedTenantId },
    { enabled: !!selectedTenantId }
  );
  
  const { data: permissions } = trpc.superadmin.listAllPermissions.useQuery();

  // Mutations
  const createRole = trpc.superadmin.createTenantRole.useMutation({
    onSuccess: () => {
      toast.success('Role created successfully');
      setShowCreateDialog(false);
      setFormName('');
      setFormDescription('');
      refetchRoles();
    },
    onError: (error) => toast.error(error.message),
  });

  const updateRole = trpc.superadmin.updateTenantRole.useMutation({
    onSuccess: () => {
      toast.success('Role updated successfully');
      setEditingRole(null);
      setFormName('');
      setFormDescription('');
      refetchRoles();
    },
    onError: (error) => toast.error(error.message),
  });

  const deleteRole = trpc.superadmin.deleteTenantRole.useMutation({
    onSuccess: () => {
      toast.success('Role deleted successfully');
      setDeleteConfirm(null);
      refetchRoles();
    },
    onError: (error) => toast.error(error.message),
  });

  const assignPermissions = trpc.superadmin.assignPermissionsToRole.useMutation({
    onSuccess: () => {
      toast.success('Permissions updated successfully');
      setEditingPermissions(null);
      setSelectedPermissions([]);
      refetchRoles();
    },
    onError: (error) => toast.error(error.message),
  });

  // Group permissions by module
  const permissionsByModule = permissions?.reduce((acc, p) => {
    if (!acc[p.module]) acc[p.module] = [];
    acc[p.module].push(p);
    return acc;
  }, {} as Record<string, Permission[]>) || {};

  const handleCreateSubmit = () => {
    if (!formName.trim() || !selectedTenantId) return;
    createRole.mutate({
      tenantId: selectedTenantId,
      name: formName.trim(),
      description: formDescription.trim() || undefined,
    });
  };

  const handleEditSubmit = () => {
    if (!editingRole || !formName.trim() || !selectedTenantId) return;
    updateRole.mutate({
      tenantId: selectedTenantId,
      roleId: editingRole.id,
      name: formName.trim(),
      description: formDescription.trim() || undefined,
    });
  };

  const handleDeleteConfirm = () => {
    if (!deleteConfirm || !selectedTenantId) return;
    deleteRole.mutate({
      tenantId: selectedTenantId,
      roleId: deleteConfirm.id,
    });
  };

  const handleSavePermissions = (roleId: string) => {
    if (!selectedTenantId) return;
    assignPermissions.mutate({
      tenantId: selectedTenantId,
      roleId,
      permissions: selectedPermissions,
    });
  };

  const openEditDialog = (role: Role) => {
    setEditingRole(role);
    setFormName(role.name);
    setFormDescription(role.description || '');
  };

  const openPermissionsEditor = (role: Role) => {
    setEditingPermissions(role.id);
    setSelectedPermissions(
      role.rolePermissions.map((rp) => ({
        permissionId: rp.permission.id,
        scope: rp.scope,
      }))
    );
  };

  const togglePermission = (permissionId: string) => {
    const exists = selectedPermissions.find((p) => p.permissionId === permissionId);
    if (exists) {
      setSelectedPermissions(selectedPermissions.filter((p) => p.permissionId !== permissionId));
    } else {
      setSelectedPermissions([...selectedPermissions, { permissionId, scope: 'all' }]);
    }
  };

  const updatePermissionScope = (permissionId: string, scope: 'all' | 'own' | 'team') => {
    setSelectedPermissions(
      selectedPermissions.map((p) =>
        p.permissionId === permissionId ? { ...p, scope } : p
      )
    );
  };

  return (
    <div className="space-y-6">
      {/* Tenant Selector */}
      <div className="flex items-center gap-4 p-4 bg-muted/30 rounded-lg">
        <Building2 className="h-5 w-5 text-muted-foreground" />
        <div className="flex-1">
          <label className="text-sm font-medium">Select Tenant</label>
          <select
            value={selectedTenantId}
            onChange={(e) => setSelectedTenantId(e.target.value)}
            className="w-full mt-1 px-3 py-2 border rounded-md bg-background"
          >
            <option value="">Choose a tenant...</option>
            {tenants.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>
      </div>

      {!selectedTenantId ? (
        <div className="text-center py-12 text-muted-foreground">
          <Building2 className="h-16 w-16 mx-auto mb-4 opacity-50" />
          <p>Select a tenant to manage its roles</p>
        </div>
      ) : rolesLoading ? (
        <div className="text-center py-12">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading roles...</p>
        </div>
      ) : (
        <>
          {/* Actions Bar */}
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium">
              {(roles as Role[] | undefined)?.length || 0} Roles
            </h3>
            <button
              onClick={() => setShowCreateDialog(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" />
              Create Role
            </button>
          </div>

          {/* Roles List */}
          <div className="space-y-3">
            {(roles as Role[] | undefined)?.map((role) => (
              <div key={role.id} className="bg-card border rounded-lg overflow-hidden">
                <div className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    {role.isSystem ? (
                      <Lock className="h-5 w-5 text-amber-500" />
                    ) : (
                      <Shield className="h-5 w-5 text-primary" />
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium">{role.name}</h4>
                        {role.isSystem && (
                          <span className="text-xs px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full">
                            System
                          </span>
                        )}
                      </div>
                      {role.description && (
                        <p className="text-sm text-muted-foreground">{role.description}</p>
                      )}
                      <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Shield className="h-3 w-3" />
                          {role.rolePermissions.length} permissions
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {role._count.memberships} members
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setExpandedRoleId(expandedRoleId === role.id ? null : role.id)}
                      className="p-2 hover:bg-muted rounded-md"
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
                          onClick={() => openEditDialog(role)}
                          className="p-2 hover:bg-muted rounded-md"
                          title="Edit role"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openPermissionsEditor(role)}
                          className="p-2 hover:bg-muted rounded-md"
                          title="Edit permissions"
                        >
                          <Shield className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(role)}
                          className="p-2 hover:bg-muted rounded-md text-red-500"
                          title="Delete role"
                          disabled={role._count.memberships > 0}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {expandedRoleId === role.id && (
                  <div className="border-t bg-muted/30 p-4">
                    <h5 className="text-sm font-medium mb-3">Assigned Permissions</h5>
                    {role.rolePermissions.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No permissions assigned</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {role.rolePermissions.map((rp) => (
                          <span
                            key={rp.permissionId}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded text-xs"
                          >
                            {rp.permission.key}
                            <span className="text-primary/70">({rp.scope})</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}

            {(roles as Role[] | undefined)?.length === 0 && (
              <div className="text-center py-8 text-muted-foreground border rounded-lg">
                <Shield className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No roles found for this tenant</p>
              </div>
            )}
          </div>
        </>
      )}

      {/* Create Role Dialog */}
      {showCreateDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowCreateDialog(false)} />
          <div className="relative bg-card border rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Create New Role</h3>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Role Name *</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border rounded-md bg-background"
                  placeholder="e.g., Project Manager"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Description</label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border rounded-md bg-background"
                  rows={3}
                  placeholder="Optional description..."
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => setShowCreateDialog(false)}
                className="px-4 py-2 text-sm border rounded-md hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateSubmit}
                disabled={!formName.trim() || createRole.isPending}
                className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
              >
                {createRole.isPending ? 'Creating...' : 'Create Role'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Role Dialog */}
      {editingRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setEditingRole(null)} />
          <div className="relative bg-card border rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Edit Role</h3>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Role Name *</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border rounded-md bg-background"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Description</label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border rounded-md bg-background"
                  rows={3}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => setEditingRole(null)}
                className="px-4 py-2 text-sm border rounded-md hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={handleEditSubmit}
                disabled={!formName.trim() || updateRole.isPending}
                className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
              >
                {updateRole.isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setDeleteConfirm(null)} />
          <div className="relative bg-card border rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="h-6 w-6 text-red-500" />
              <h3 className="text-lg font-semibold">Delete Role</h3>
            </div>
            <p className="text-muted-foreground mb-6">
              Are you sure you want to delete the role "{deleteConfirm.name}"? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 text-sm border rounded-md hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={deleteRole.isPending}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
              >
                {deleteRole.isPending ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Permissions Editor Dialog */}
      {editingPermissions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setEditingPermissions(null)} />
          <div className="relative bg-card border rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[80vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b">
              <h3 className="text-lg font-semibold">Edit Permissions</h3>
              <p className="text-sm text-muted-foreground">
                Select permissions to assign to this role
              </p>
            </div>
            
            <div className="flex-1 overflow-auto p-6">
              {Object.entries(permissionsByModule).map(([module, perms]) => (
                <div key={module} className="mb-6">
                  <h4 className="text-sm font-semibold text-muted-foreground uppercase mb-3">
                    {module}
                  </h4>
                  <div className="space-y-2">
                    {perms.map((perm) => {
                      const selected = selectedPermissions.find((p) => p.permissionId === perm.id);
                      return (
                        <div
                          key={perm.id}
                          className={`flex items-center justify-between p-3 border rounded-lg ${
                            selected ? 'border-primary bg-primary/5' : ''
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => togglePermission(perm.id)}
                              className={`w-5 h-5 rounded border flex items-center justify-center ${
                                selected
                                  ? 'bg-primary border-primary text-primary-foreground'
                                  : 'border-muted-foreground'
                              }`}
                            >
                              {selected && <Check className="h-3 w-3" />}
                            </button>
                            <div>
                              <code className="text-sm font-mono">{perm.key}</code>
                              <p className="text-xs text-muted-foreground">{perm.description}</p>
                            </div>
                          </div>
                          
                          {selected && (
                            <select
                              value={selected.scope}
                              onChange={(e) => updatePermissionScope(perm.id, e.target.value as 'all' | 'own' | 'team')}
                              className="text-sm px-2 py-1 border rounded bg-background"
                            >
                              {perm.scopeSupport.map((scope) => (
                                <option key={scope} value={scope}>
                                  {scope}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-6 border-t flex justify-between items-center">
              <span className="text-sm text-muted-foreground">
                {selectedPermissions.length} permission(s) selected
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setEditingPermissions(null)}
                  className="px-4 py-2 text-sm border rounded-md hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleSavePermissions(editingPermissions)}
                  disabled={assignPermissions.isPending}
                  className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
                >
                  {assignPermissions.isPending ? 'Saving...' : 'Save Permissions'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
