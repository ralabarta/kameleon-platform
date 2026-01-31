/**
 * Group Detail Page
 *
 * Page for viewing and managing a specific user group.
 */

'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import {
  Users,
  ArrowLeft,
  Shield,
  UserPlus,
  Trash2,
  Settings,
} from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/app-shell';
import { MemberSelector } from '@/components/groups/member-selector';
import Link from 'next/link';

export default function GroupDetailPage() {
  const params = useParams();
  const groupId = params.id as string;

  const [activeTab, setActiveTab] = useState<'members' | 'roles'>('members');

  const { data: group, isLoading, refetch } = trpc.userGroups.getGroup.useQuery({ groupId });
  const { data: roles } = trpc.rbac.listRoles.useQuery();

  const addUser = trpc.userGroups.addUsersToGroup.useMutation({
    onSuccess: () => {
      toast.success('User added to group');
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const removeUser = trpc.userGroups.removeUsersFromGroup.useMutation({
    onSuccess: () => {
      toast.success('User removed from group');
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const assignRole = trpc.userGroups.assignRolesToGroup.useMutation({
    onSuccess: () => {
      toast.success('Role assigned to group');
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const unassignRole = trpc.userGroups.removeRolesFromGroup.useMutation({
    onSuccess: () => {
      toast.success('Role removed from group');
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const handleAddUser = async (userId: string) => {
    await addUser.mutateAsync({ groupId, userIds: [userId] });
  };

  const handleRemoveUser = async (userId: string) => {
    if (confirm('Remove this user from the group?')) {
      await removeUser.mutateAsync({ groupId, userIds: [userId] });
    }
  };

  const handleToggleRole = async (roleId: string, isAssigned: boolean) => {
    if (isAssigned) {
      await unassignRole.mutateAsync({ groupId, roleIds: [roleId] });
    } else {
      await assignRole.mutateAsync({ groupId, roleIds: [roleId] });
    }
  };

  if (isLoading) {
    return (
      <AppShell>
        <div className="p-8">
          <div className="animate-pulse">
            <div className="h-8 bg-muted rounded w-48 mb-4"></div>
            <div className="h-4 bg-muted rounded w-96 mb-8"></div>
            <div className="h-64 bg-muted rounded"></div>
          </div>
        </div>
      </AppShell>
    );
  }

  if (!group) {
    return (
      <AppShell>
        <div className="p-8 text-center">
          <h1 className="text-2xl font-bold mb-2">Group Not Found</h1>
          <p className="text-muted-foreground mb-4">
            The group you are looking for does not exist.
          </p>
          <Link href="/settings/groups" className="text-primary hover:underline">
            Back to Groups
          </Link>
        </div>
      </AppShell>
    );
  }

  const memberUserIds = group.members?.map((m) => m.userId) || [];
  const assignedRoleIds = group.roleAssignments?.map((r) => r.roleId) || [];

  return (
    <AppShell>
      <div className="p-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-start gap-4">
            <Link
              href="/settings/groups"
              className="p-2 hover:bg-accent rounded-md mt-1"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="flex items-center gap-4">
              <div
                className="h-14 w-14 rounded-full flex items-center justify-center"
                style={{ backgroundColor: group.color || '#3b82f6' }}
              >
                <Users className="h-7 w-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">{group.name}</h1>
                {group.description && (
                  <p className="text-muted-foreground">{group.description}</p>
                )}
              </div>
            </div>
          </div>

          <Link
            href={`/settings/groups/${groupId}/edit`}
            className="flex items-center gap-2 px-4 py-2 border rounded-md hover:bg-accent"
          >
            <Settings className="h-4 w-4" />
            Edit Group
          </Link>
        </div>

        {/* Tabs */}
        <div className="border-b mb-6">
          <div className="flex gap-4">
            <button
              onClick={() => setActiveTab('members')}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 -mb-px transition-colors ${
                activeTab === 'members'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <UserPlus className="h-4 w-4" />
              Members ({group.members?.length || 0})
            </button>
            <button
              onClick={() => setActiveTab('roles')}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 -mb-px transition-colors ${
                activeTab === 'roles'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <Shield className="h-4 w-4" />
              Roles ({group.roleAssignments?.length || 0})
            </button>
          </div>
        </div>

        {/* Content */}
        {activeTab === 'members' && (
          <div className="space-y-6">
            <div className="bg-card border rounded-lg p-6">
              <h2 className="text-lg font-semibold mb-4">Add Members</h2>
              <MemberSelector
                groupId={groupId}
                selectedUserIds={memberUserIds}
                onAdd={handleAddUser}
                onRemove={(userId) => handleRemoveUser(userId)}
              />
            </div>

            <div className="bg-card border rounded-lg">
              <div className="p-4 border-b">
                <h2 className="font-semibold">Group Members</h2>
              </div>
              {group.members && group.members.length > 0 ? (
                <div className="divide-y">
                  {group.members.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between p-4 hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-primary/10 rounded-full flex items-center justify-center">
                          <span className="font-medium text-primary">
                            {(member.user?.name || member.user?.email || '?')
                              .charAt(0)
                              .toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium">
                            {member.user?.name || 'Unnamed User'}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {member.user?.email}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleRemoveUser(member.userId)}
                        className="p-2 text-destructive hover:bg-destructive/10 rounded-md"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-muted-foreground">
                  No members in this group yet
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'roles' && (
          <div className="bg-card border rounded-lg">
            <div className="p-4 border-b">
              <h2 className="font-semibold">Assigned Roles</h2>
              <p className="text-sm text-muted-foreground mt-1">
                All members of this group will inherit permissions from these roles
              </p>
            </div>
            {roles && roles.length > 0 ? (
              <div className="divide-y">
                {roles.map((role) => {
                  const isAssigned = assignedRoleIds.includes(role.id);
                  return (
                    <div
                      key={role.id}
                      className="flex items-center justify-between p-4 hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-primary/10 rounded-full flex items-center justify-center">
                          <Shield className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">{role.name}</p>
                          {role.description && (
                            <p className="text-sm text-muted-foreground">
                              {role.description}
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => handleToggleRole(role.id, isAssigned)}
                        className={`px-4 py-2 text-sm rounded-md transition-colors ${
                          isAssigned
                            ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                            : 'border hover:bg-accent'
                        }`}
                      >
                        {isAssigned ? 'Assigned' : 'Assign'}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center text-muted-foreground">
                No roles available. Create roles first in the Roles settings.
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
