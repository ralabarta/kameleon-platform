'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc';
import { PermissionGate } from '@/components/rbac';
import { PLATFORM_PERMISSIONS } from '@kameleon/platform-types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Users, UserPlus, Loader2, UserMinus } from 'lucide-react';

interface ProjectMembersDialogProps {
  projectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProjectMembersDialog({ projectId, open, onOpenChange }: ProjectMembersDialogProps) {
  const t = useTranslations('projects');
  const utils = trpc.useUtils();

  const [selectedUserId, setSelectedUserId] = useState<string>('');

  const { data: members, isLoading: isLoadingMembers } = trpc.projects.listMembers.useQuery(
    { projectId },
    { enabled: open }
  );

  const { data: tenantMemberships, isLoading: isLoadingTenant } = trpc.membership.list.useQuery(
    { limit: 100 },
    { enabled: open }
  );

  const addMemberMutation = trpc.projects.addMember.useMutation({
    onSuccess: () => {
      toast.success(t('members.addSuccess'));
      utils.projects.listMembers.invalidate({ projectId });
      utils.projects.getById.invalidate({ projectId });
      setSelectedUserId('');
    },
    onError: (error) => {
      toast.error(t('members.addError'), { description: error.message });
    },
  });

  const removeMemberMutation = trpc.projects.removeMember.useMutation({
    onSuccess: () => {
      toast.success(t('members.removeSuccess'));
      utils.projects.listMembers.invalidate({ projectId });
      utils.projects.getById.invalidate({ projectId });
    },
    onError: (error) => {
      toast.error(t('members.removeError'), { description: error.message });
    },
  });

  const currentMemberIds = new Set(members?.map((m) => m.userId) || []);
  const availableUsers =
    tenantMemberships?.memberships.filter((m) => !currentMemberIds.has(m.user.id)) || [];

  const handleAddMember = () => {
    if (!selectedUserId) return;
    addMemberMutation.mutate({ projectId, userId: selectedUserId });
  };

  const handleRemoveMember = (userId: string) => {
    removeMemberMutation.mutate({ projectId, userId });
  };

  const isLoading = isLoadingMembers || isLoadingTenant;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            {t('members.title')}
          </DialogTitle>
          <DialogDescription>{t('members.description')}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <PermissionGate permission={PLATFORM_PERMISSIONS.PROJECT_MEMBERS_MANAGE}>
            <div className="flex gap-2">
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder={t('members.selectUser')} />
                </SelectTrigger>
                <SelectContent>
                  {availableUsers.length === 0 ? (
                    <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                      {t('members.noAvailableUsers')}
                    </div>
                  ) : (
                    availableUsers.map((m) => (
                      <SelectItem key={m.user.id} value={m.user.id}>
                        <div className="flex flex-col">
                          <span>{m.user.name}</span>
                          <span className="text-xs text-muted-foreground">{m.user.email}</span>
                        </div>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              <Button
                onClick={handleAddMember}
                disabled={!selectedUserId || addMemberMutation.isPending}
                size="icon"
              >
                {addMemberMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="h-4 w-4" />
                )}
              </Button>
            </div>
          </PermissionGate>

          <div className="border rounded-lg divide-y max-h-64 overflow-y-auto">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : members && members.length > 0 ? (
              members.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between px-3 py-2 hover:bg-muted/50"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-sm font-medium text-primary">
                        {member.user.name?.charAt(0)?.toUpperCase() || '?'}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium">{member.user.name}</p>
                      <p className="text-xs text-muted-foreground">{member.user.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {member.role && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-muted">
                        {member.role.name}
                      </span>
                    )}
                    <PermissionGate permission={PLATFORM_PERMISSIONS.PROJECT_MEMBERS_MANAGE}>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => handleRemoveMember(member.userId)}
                        disabled={removeMemberMutation.isPending}
                      >
                        {removeMemberMutation.isPending ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <UserMinus className="h-3 w-3" />
                        )}
                      </Button>
                    </PermissionGate>
                  </div>
                </div>
              ))
            ) : (
              <div className="px-3 py-8 text-center text-sm text-muted-foreground">
                {t('members.empty')}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
