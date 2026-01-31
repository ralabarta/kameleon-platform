/**
 * Members Page
 *
 * Manage organization members, invitations, and roles.
 */

'use client';

import { useState } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { trpc } from '@/lib/trpc';
import { MembersList } from '@/components/members/members-list';
import { InviteMemberDialog } from '@/components/members/invite-member-dialog';
import { UserPlus } from 'lucide-react';

export default function MembersPage() {
  const [showInviteDialog, setShowInviteDialog] = useState(false);

  const { data: members, isLoading, refetch } = trpc.membership.list.useQuery({
    limit: 50,
    offset: 0,
  });

  return (
    <AppShell>
      <div className="page-padding">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 sm:mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Members</h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Manage your organization members and invitations
            </p>
          </div>
          <button
            onClick={() => setShowInviteDialog(true)}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 w-full sm:w-auto"
          >
            <UserPlus className="h-4 w-4" />
            Invite Member
          </button>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading members...</p>
          </div>
        ) : (
          <MembersList members={members?.memberships || []} onUpdate={refetch} />
        )}

        <InviteMemberDialog
          open={showInviteDialog}
          onClose={() => setShowInviteDialog(false)}
          onSuccess={() => {
            setShowInviteDialog(false);
            refetch();
          }}
        />
      </div>
    </AppShell>
  );
}
