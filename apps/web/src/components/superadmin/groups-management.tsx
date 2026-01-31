'use client';

/**
 * Groups Management Component
 * 
 * Manages user groups for a selected tenant:
 * - Tenant selector
 * - List groups with members/roles count
 * - Create/Edit/Delete groups
 * - Manage group members and role assignments
 */

import { useState } from 'react';
import { 
  Building2, 
  Plus, 
  Edit, 
  Trash2, 
  RefreshCw, 
  Users,
  UserPlus,
  UserMinus,
  Shield,
  AlertTriangle,
  UsersRound
} from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';

interface GroupMember {
  userId: string;
  user: { id: string; name: string | null; email: string };
}

interface GroupRole {
  roleId: string;
  role: { id: string; name: string; description: string | null; isSystem: boolean };
}

interface Group {
  id: string;
  name: string;
  description: string | null;
  color: string | null;
  _count: { members: number; roleAssignments: number };
}

interface GroupDetails extends Group {
  members: GroupMember[];
  roleAssignments: GroupRole[];
}

interface TenantMember {
  id: string;
  userId: string;
  user: { id: string; name: string | null; email: string };
  role: { id: string; name: string };
}

interface Role {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
}

export default function GroupsManagement() {
  const [selectedTenantId, setSelectedTenantId] = useState<string>('');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingGroup, setEditingGroup] = useState<Group | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<Group | null>(null);
  const [managingMembers, setManagingMembers] = useState<string | null>(null);
  const [managingRoles, setManagingRoles] = useState<string | null>(null);
  
  // Form state
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formColor, setFormColor] = useState('#6366f1');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);

  // Queries
  const { data: tenantsData } = trpc.superadmin.getTenants.useQuery({ includeInactive: false });
  const tenants = tenantsData?.tenants || [];
  
  const { data: groups, isLoading: groupsLoading, refetch: refetchGroups } = trpc.superadmin.listTenantGroups.useQuery(
    { tenantId: selectedTenantId },
    { enabled: !!selectedTenantId }
  );

  const { data: groupDetails } = trpc.superadmin.getTenantGroup.useQuery(
    { tenantId: selectedTenantId, groupId: managingMembers || managingRoles || '' },
    { enabled: !!(selectedTenantId && (managingMembers || managingRoles)) }
  );

  const { data: tenantMembers } = trpc.superadmin.getTenantMembers.useQuery(
    { tenantId: selectedTenantId },
    { enabled: !!selectedTenantId && !!managingMembers }
  );

  const { data: tenantRoles } = trpc.superadmin.getTenantRoles.useQuery(
    { tenantId: selectedTenantId },
    { enabled: !!selectedTenantId && !!managingRoles }
  );

  // Mutations
  const createGroup = trpc.superadmin.createTenantGroup.useMutation({
    onSuccess: () => {
      toast.success('Group created successfully');
      setShowCreateDialog(false);
      resetForm();
      refetchGroups();
    },
    onError: (error) => toast.error(error.message),
  });

  const updateGroup = trpc.superadmin.updateTenantGroup.useMutation({
    onSuccess: () => {
      toast.success('Group updated successfully');
      setEditingGroup(null);
      resetForm();
      refetchGroups();
    },
    onError: (error) => toast.error(error.message),
  });

  const deleteGroup = trpc.superadmin.deleteTenantGroup.useMutation({
    onSuccess: () => {
      toast.success('Group deleted successfully');
      setDeleteConfirm(null);
      refetchGroups();
    },
    onError: (error) => toast.error(error.message),
  });

  const addMembers = trpc.superadmin.addMembersToGroup.useMutation({
    onSuccess: (data) => {
      toast.success(`Added ${data.added} member(s)`);
      setSelectedMemberIds([]);
      refetchGroups();
    },
    onError: (error) => toast.error(error.message),
  });

  const removeMembers = trpc.superadmin.removeMembersFromGroup.useMutation({
    onSuccess: (data) => {
      toast.success(`Removed ${data.removed} member(s)`);
      refetchGroups();
    },
    onError: (error) => toast.error(error.message),
  });

  const assignRoles = trpc.superadmin.assignRolesToTenantGroup.useMutation({
    onSuccess: (data) => {
      toast.success(`Assigned ${data.assigned} role(s)`);
      setSelectedRoleIds([]);
      refetchGroups();
    },
    onError: (error) => toast.error(error.message),
  });

  const removeRoles = trpc.superadmin.removeRolesFromTenantGroup.useMutation({
    onSuccess: (data) => {
      toast.success(`Removed ${data.removed} role(s)`);
      refetchGroups();
    },
    onError: (error) => toast.error(error.message),
  });

  const resetForm = () => {
    setFormName('');
    setFormDescription('');
    setFormColor('#6366f1');
  };

  const handleCreateSubmit = () => {
    if (!formName.trim() || !selectedTenantId) return;
    createGroup.mutate({
      tenantId: selectedTenantId,
      name: formName.trim(),
      description: formDescription.trim() || undefined,
      color: formColor || undefined,
    });
  };

  const handleEditSubmit = () => {
    if (!editingGroup || !formName.trim() || !selectedTenantId) return;
    updateGroup.mutate({
      tenantId: selectedTenantId,
      groupId: editingGroup.id,
      name: formName.trim(),
      description: formDescription.trim() || undefined,
      color: formColor || undefined,
    });
  };

  const handleDeleteConfirm = () => {
    if (!deleteConfirm || !selectedTenantId) return;
    deleteGroup.mutate({
      tenantId: selectedTenantId,
      groupId: deleteConfirm.id,
    });
  };

  const openEditDialog = (group: Group) => {
    setEditingGroup(group);
    setFormName(group.name);
    setFormDescription(group.description || '');
    setFormColor(group.color || '#6366f1');
  };

  const handleAddMembers = () => {
    if (!managingMembers || selectedMemberIds.length === 0) return;
    addMembers.mutate({
      tenantId: selectedTenantId,
      groupId: managingMembers,
      userIds: selectedMemberIds,
    });
  };

  const handleRemoveMember = (userId: string) => {
    if (!managingMembers) return;
    removeMembers.mutate({
      tenantId: selectedTenantId,
      groupId: managingMembers,
      userIds: [userId],
    });
  };

  const handleAssignRoles = () => {
    if (!managingRoles || selectedRoleIds.length === 0) return;
    assignRoles.mutate({
      tenantId: selectedTenantId,
      groupId: managingRoles,
      roleIds: selectedRoleIds,
    });
  };

  const handleRemoveRole = (roleId: string) => {
    if (!managingRoles) return;
    removeRoles.mutate({
      tenantId: selectedTenantId,
      groupId: managingRoles,
      roleIds: [roleId],
    });
  };

  // Get members not already in group
  const availableMembers = (tenantMembers as TenantMember[] | undefined)?.filter(
    (m) => !(groupDetails as GroupDetails | undefined)?.members.some((gm) => gm.user.id === m.user.id)
  ) || [];

  // Get roles not already assigned
  const availableRoles = (tenantRoles as Role[] | undefined)?.filter(
    (r) => !(groupDetails as GroupDetails | undefined)?.roleAssignments.some((ra) => ra.role.id === r.id)
  ) || [];

  const colorPresets = ['#6366f1', '#8b5cf6', '#ec4899', '#14b8a6', '#f59e0b', '#ef4444', '#10b981', '#3b82f6'];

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
          <p>Select a tenant to manage its user groups</p>
        </div>
      ) : groupsLoading ? (
        <div className="text-center py-12">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading groups...</p>
        </div>
      ) : (
        <>
          {/* Actions Bar */}
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium">
              {(groups as Group[] | undefined)?.length || 0} Groups
            </h3>
            <button
              onClick={() => setShowCreateDialog(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" />
              Create Group
            </button>
          </div>

          {/* Groups Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(groups as Group[] | undefined)?.map((group) => (
              <div key={group.id} className="bg-card border rounded-lg p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: group.color || '#6366f1' }}
                    />
                    <h4 className="font-medium">{group.name}</h4>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditDialog(group)}
                      className="p-1.5 hover:bg-muted rounded-md"
                      title="Edit"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeleteConfirm(group)}
                      className="p-1.5 hover:bg-muted rounded-md text-red-500"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {group.description && (
                  <p className="text-sm text-muted-foreground mb-3">{group.description}</p>
                )}

                <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                  <span className="flex items-center gap-1">
                    <Users className="h-4 w-4" />
                    {group._count.members} members
                  </span>
                  <span className="flex items-center gap-1">
                    <Shield className="h-4 w-4" />
                    {group._count.roleAssignments} roles
                  </span>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setManagingMembers(group.id)}
                    className="flex-1 flex items-center justify-center gap-1 px-3 py-2 text-sm border rounded-md hover:bg-muted"
                  >
                    <UserPlus className="h-4 w-4" />
                    Members
                  </button>
                  <button
                    onClick={() => setManagingRoles(group.id)}
                    className="flex-1 flex items-center justify-center gap-1 px-3 py-2 text-sm border rounded-md hover:bg-muted"
                  >
                    <Shield className="h-4 w-4" />
                    Roles
                  </button>
                </div>
              </div>
            ))}

            {(groups as Group[] | undefined)?.length === 0 && (
              <div className="col-span-full text-center py-12 text-muted-foreground border rounded-lg">
                <UsersRound className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="font-medium">No groups found</p>
                <p className="text-sm">Create a group to organize users</p>
              </div>
            )}
          </div>
        </>
      )}

      {/* Create/Edit Group Dialog */}
      {(showCreateDialog || editingGroup) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => { setShowCreateDialog(false); setEditingGroup(null); }} />
          <div className="relative bg-card border rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">
              {editingGroup ? 'Edit Group' : 'Create New Group'}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Group Name *</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border rounded-md bg-background"
                  placeholder="e.g., Project Managers"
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
              <div>
                <label className="text-sm font-medium mb-2 block">Color</label>
                <div className="flex gap-2 flex-wrap">
                  {colorPresets.map((color) => (
                    <button
                      key={color}
                      onClick={() => setFormColor(color)}
                      className={`w-8 h-8 rounded-full border-2 ${formColor === color ? 'border-primary' : 'border-transparent'}`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => { setShowCreateDialog(false); setEditingGroup(null); resetForm(); }}
                className="px-4 py-2 text-sm border rounded-md hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={editingGroup ? handleEditSubmit : handleCreateSubmit}
                disabled={!formName.trim() || createGroup.isPending || updateGroup.isPending}
                className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
              >
                {createGroup.isPending || updateGroup.isPending ? 'Saving...' : (editingGroup ? 'Save Changes' : 'Create Group')}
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
              <h3 className="text-lg font-semibold">Delete Group</h3>
            </div>
            <p className="text-muted-foreground mb-6">
              Are you sure you want to delete "{deleteConfirm.name}"? All member assignments will be removed.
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
                disabled={deleteGroup.isPending}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
              >
                {deleteGroup.isPending ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manage Members Dialog */}
      {managingMembers && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => { setManagingMembers(null); setSelectedMemberIds([]); }} />
          <div className="relative bg-card border rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[80vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b">
              <h3 className="text-lg font-semibold">Manage Members</h3>
              <p className="text-sm text-muted-foreground">Add or remove users from this group</p>
            </div>
            
            <div className="flex-1 overflow-auto p-6 space-y-6">
              {/* Current Members */}
              <div>
                <h4 className="text-sm font-medium mb-3">Current Members ({(groupDetails as GroupDetails | undefined)?.members?.length || 0})</h4>
                {(groupDetails as GroupDetails | undefined)?.members?.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No members yet</p>
                ) : (
                  <div className="space-y-2">
                    {(groupDetails as GroupDetails | undefined)?.members?.map((m) => (
                      <div key={m.userId} className="flex items-center justify-between p-2 border rounded-md">
                        <div>
                          <p className="font-medium">{m.user.name || 'Unnamed'}</p>
                          <p className="text-xs text-muted-foreground">{m.user.email}</p>
                        </div>
                        <button
                          onClick={() => handleRemoveMember(m.user.id)}
                          className="p-1.5 hover:bg-muted rounded-md text-red-500"
                        >
                          <UserMinus className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add Members */}
              {availableMembers.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium mb-3">Add Members</h4>
                  <div className="space-y-2 max-h-48 overflow-auto">
                    {availableMembers.map((m) => (
                      <label key={m.id} className="flex items-center gap-3 p-2 border rounded-md cursor-pointer hover:bg-muted/50">
                        <input
                          type="checkbox"
                          checked={selectedMemberIds.includes(m.user.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedMemberIds([...selectedMemberIds, m.user.id]);
                            } else {
                              setSelectedMemberIds(selectedMemberIds.filter((id) => id !== m.user.id));
                            }
                          }}
                          className="rounded"
                        />
                        <div className="flex-1">
                          <p className="font-medium">{m.user.name || 'Unnamed'}</p>
                          <p className="text-xs text-muted-foreground">{m.user.email}</p>
                        </div>
                        <span className="text-xs text-muted-foreground">{m.role.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 border-t flex justify-between">
              <button
                onClick={() => { setManagingMembers(null); setSelectedMemberIds([]); }}
                className="px-4 py-2 text-sm border rounded-md hover:bg-muted"
              >
                Close
              </button>
              {selectedMemberIds.length > 0 && (
                <button
                  onClick={handleAddMembers}
                  disabled={addMembers.isPending}
                  className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
                >
                  {addMembers.isPending ? 'Adding...' : `Add ${selectedMemberIds.length} Member(s)`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Manage Roles Dialog */}
      {managingRoles && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => { setManagingRoles(null); setSelectedRoleIds([]); }} />
          <div className="relative bg-card border rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[80vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b">
              <h3 className="text-lg font-semibold">Manage Roles</h3>
              <p className="text-sm text-muted-foreground">Assign roles to grant permissions to group members</p>
            </div>
            
            <div className="flex-1 overflow-auto p-6 space-y-6">
              {/* Current Roles */}
              <div>
                <h4 className="text-sm font-medium mb-3">Assigned Roles ({(groupDetails as GroupDetails | undefined)?.roleAssignments?.length || 0})</h4>
                {(groupDetails as GroupDetails | undefined)?.roleAssignments?.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No roles assigned yet</p>
                ) : (
                  <div className="space-y-2">
                    {(groupDetails as GroupDetails | undefined)?.roleAssignments?.map((ra) => (
                      <div key={ra.roleId} className="flex items-center justify-between p-3 border rounded-md">
                        <div className="flex items-center gap-2">
                          <Shield className="h-4 w-4 text-primary" />
                          <div>
                            <p className="font-medium">{ra.role.name}</p>
                            {ra.role.description && (
                              <p className="text-xs text-muted-foreground">{ra.role.description}</p>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => handleRemoveRole(ra.role.id)}
                          className="p-1.5 hover:bg-muted rounded-md text-red-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add Roles */}
              {availableRoles.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium mb-3">Add Roles</h4>
                  <div className="space-y-2">
                    {availableRoles.map((r) => (
                      <label key={r.id} className="flex items-center gap-3 p-3 border rounded-md cursor-pointer hover:bg-muted/50">
                        <input
                          type="checkbox"
                          checked={selectedRoleIds.includes(r.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedRoleIds([...selectedRoleIds, r.id]);
                            } else {
                              setSelectedRoleIds(selectedRoleIds.filter((id) => id !== r.id));
                            }
                          }}
                          className="rounded"
                        />
                        <Shield className="h-4 w-4 text-muted-foreground" />
                        <div className="flex-1">
                          <p className="font-medium">{r.name}</p>
                          {r.description && (
                            <p className="text-xs text-muted-foreground">{r.description}</p>
                          )}
                        </div>
                        {r.isSystem && (
                          <span className="text-xs px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full">System</span>
                        )}
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 border-t flex justify-between">
              <button
                onClick={() => { setManagingRoles(null); setSelectedRoleIds([]); }}
                className="px-4 py-2 text-sm border rounded-md hover:bg-muted"
              >
                Close
              </button>
              {selectedRoleIds.length > 0 && (
                <button
                  onClick={handleAssignRoles}
                  disabled={assignRoles.isPending}
                  className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
                >
                  {assignRoles.isPending ? 'Assigning...' : `Assign ${selectedRoleIds.length} Role(s)`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
