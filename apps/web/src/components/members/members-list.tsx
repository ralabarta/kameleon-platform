/**
 * Members List
 *
 * Display and manage organization members.
 */

'use client';

import { MembershipStatus } from '@kameleon/platform-types';
import { trpc, RouterOutputs } from '@/lib/trpc';
import { toast } from 'sonner';
import clsx from 'clsx';

// Use API-inferred type instead of manual interface
type Member = RouterOutputs['membership']['list']['memberships'][number];

interface MembersListProps {
  members: Member[];
  onUpdate: () => void;
}

const statusColors = {
  active: 'bg-green-100 text-green-800',
  invited: 'bg-yellow-100 text-yellow-800',
  suspended: 'bg-red-100 text-red-800',
};

export function MembersList({ members, onUpdate }: MembersListProps) {
  const updateStatus = trpc.membership.updateStatus.useMutation({
    onSuccess: () => {
      toast.success('Member status updated');
      onUpdate();
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to update status');
    },
  });

  const handleStatusChange = (membershipId: string, newStatus: MembershipStatus) => {
    if (confirm(`Are you sure you want to change this member's status to ${newStatus}?`)) {
      updateStatus.mutate({ membershipId, status: newStatus });
    }
  };

  if (members.length === 0) {
    return (
      <div className="bg-card border rounded-lg p-12 text-center">
        <p className="text-muted-foreground">No members found</p>
        <p className="text-sm text-muted-foreground mt-2">
          Invite your first team member to get started
        </p>
      </div>
    );
  }

  return (
    <div className="bg-card border rounded-lg">
      <table className="w-full">
        <thead className="bg-muted/50 border-b">
          <tr>
            <th className="text-left px-6 py-3 text-sm font-medium">Member</th>
            <th className="text-left px-6 py-3 text-sm font-medium">Role</th>
            <th className="text-left px-6 py-3 text-sm font-medium">Status</th>
            <th className="text-left px-6 py-3 text-sm font-medium">Joined</th>
            <th className="text-left px-6 py-3 text-sm font-medium">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {members.map((member) => (
            <tr key={member.id} className="hover:bg-muted/20">
              <td className="px-6 py-4">
                <div>
                  <p className="font-medium">{member.user.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {member.user.email}
                  </p>
                </div>
              </td>
              <td className="px-6 py-4">
                {member.role ? (
                  <div className="group relative inline-block">
                    <span 
                      className="text-sm font-medium cursor-help flex items-center gap-1"
                      title={member.role.description || 'No description'}
                    >
                      {member.role.name}
                      <svg 
                        className="h-3 w-3 text-muted-foreground opacity-50 group-hover:opacity-100" 
                        fill="none" 
                        viewBox="0 0 24 24" 
                        stroke="currentColor"
                      >
                        <path 
                          strokeLinecap="round" 
                          strokeLinejoin="round" 
                          strokeWidth={2} 
                          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" 
                        />
                      </svg>
                    </span>
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground italic">
                    No role assigned
                  </span>
                )}
              </td>
              <td className="px-6 py-4">
                <span
                  className={clsx(
                    'inline-block px-2 py-1 text-xs font-medium rounded-full',
                    statusColors[member.status]
                  )}
                >
                  {member.status}
                </span>
              </td>
              <td className="px-6 py-4 text-sm text-muted-foreground">
                {new Date(member.createdAt).toLocaleDateString()}
              </td>
              <td className="px-6 py-4">
                <div className="flex gap-2">
                  {member.status === 'active' && (
                    <button
                      onClick={() =>
                        handleStatusChange(member.id, MembershipStatus.SUSPENDED)
                      }
                      className="text-sm text-red-600 hover:underline"
                    >
                      Suspend
                    </button>
                  )}
                  {member.status === 'suspended' && (
                    <button
                      onClick={() =>
                        handleStatusChange(member.id, MembershipStatus.ACTIVE)
                      }
                      className="text-sm text-green-600 hover:underline"
                    >
                      Activate
                    </button>
                  )}
                  {member.status === 'invited' && (
                    <span className="text-sm text-muted-foreground">
                      Pending
                    </span>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
