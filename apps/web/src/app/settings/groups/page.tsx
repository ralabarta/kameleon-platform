/**
 * User Groups Management Page
 *
 * Main page for viewing and managing user groups.
 */

'use client';

import { useState } from 'react';
import { Plus, Users } from 'lucide-react';
import { GroupsList } from '@/components/groups/groups-list';
import { GroupDialog } from '@/components/groups/group-dialog';
import { AppShell } from '@/components/layout/app-shell';
import { trpc } from '@/lib/trpc';

type GroupData = { id: string; name: string; description?: string | null; color?: string | null };

export default function GroupsPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<GroupData | null>(null);

  const utils = trpc.useUtils();

  const handleEdit = (group: GroupData) => {
    setSelectedGroup(group);
    setIsDialogOpen(true);
  };

  const handleClose = () => {
    setIsDialogOpen(false);
    setSelectedGroup(null);
  };

  const handleSuccess = () => {
    utils.userGroups.listGroups.invalidate();
  };

  return (
    <AppShell>
      <div className="p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Users className="h-7 w-7" />
              User Groups
            </h1>
            <p className="text-muted-foreground mt-1">
              Organize users and assign permissions to groups
            </p>
          </div>
          <button
            onClick={() => setIsDialogOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            Create Group
          </button>
        </div>

        <GroupsList onEdit={handleEdit} />

        <GroupDialog
          group={selectedGroup}
          isOpen={isDialogOpen}
          onClose={handleClose}
          onSuccess={handleSuccess}
        />
      </div>
    </AppShell>
  );
}
