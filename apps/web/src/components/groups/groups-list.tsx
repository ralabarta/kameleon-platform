/**
 * Groups List Component
 *
 * Displays a list of user groups with actions.
 */

'use client';

import { useState } from 'react';
import { Users, MoreVertical, Edit, Trash2, UserPlus, Shield } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import Link from 'next/link';

interface GroupsListProps {
  onEdit: (group: { id: string; name: string; description?: string | null; color?: string | null }) => void;
}

export function GroupsList({ onEdit }: GroupsListProps) {
  const [actionMenuId, setActionMenuId] = useState<string | null>(null);

  const { data: groups, isLoading, refetch } = trpc.userGroups.listGroups.useQuery();
  const deleteGroupMutation = trpc.userGroups.deleteGroup.useMutation({
    onSuccess: () => {
      toast.success('Group deleted');
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const handleDelete = async (groupId: string) => {
    if (confirm('Are you sure you want to delete this group? This action cannot be undone.')) {
      await deleteGroupMutation.mutateAsync({ groupId });
    }
    setActionMenuId(null);
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-card border rounded-lg p-4 animate-pulse">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-muted rounded-full"></div>
              <div className="flex-1">
                <div className="h-4 bg-muted rounded w-32 mb-2"></div>
                <div className="h-3 bg-muted rounded w-48"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!groups || groups.length === 0) {
    return (
      <div className="bg-card border rounded-lg p-8 text-center">
        <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-semibold mb-2">No groups yet</h3>
        <p className="text-muted-foreground">
          Create your first group to organize users and assign permissions
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {groups.map((group) => (
        <div
          key={group.id}
          className="bg-card border rounded-lg p-4 hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between">
            <Link
              href={`/settings/groups/${group.id}`}
              className="flex items-center gap-3 flex-1"
            >
              <div
                className="h-10 w-10 rounded-full flex items-center justify-center"
                style={{ backgroundColor: group.color || '#3b82f6' }}
              >
                <Users className="h-5 w-5 text-white" />
              </div>
              <div>
                <h3 className="font-medium">{group.name}</h3>
                {group.description && (
                  <p className="text-sm text-muted-foreground line-clamp-1">
                    {group.description}
                  </p>
                )}
              </div>
            </Link>

            <div className="flex items-center gap-4">
              {/* Stats */}
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <UserPlus className="h-4 w-4" />
                  <span>{group._count?.members || 0} members</span>
                </div>
                <div className="flex items-center gap-1">
                  <Shield className="h-4 w-4" />
                  <span>{group._count?.roleAssignments || 0} roles</span>
                </div>
              </div>

              {/* Actions */}
              <div className="relative">
                <button
                  onClick={() => setActionMenuId(actionMenuId === group.id ? null : group.id)}
                  className="p-2 hover:bg-accent rounded-md"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>

                {actionMenuId === group.id && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setActionMenuId(null)}
                    />
                    <div className="absolute right-0 top-full mt-1 z-20 bg-card border rounded-md shadow-lg py-1 min-w-[120px]">
                      <button
                        onClick={() => {
                          onEdit(group);
                          setActionMenuId(null);
                        }}
                        className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent"
                      >
                        <Edit className="h-4 w-4" />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(group.id)}
                        className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
