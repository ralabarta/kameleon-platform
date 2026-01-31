/**
 * Member Selector Component
 *
 * Multi-select component for adding/removing users from a group.
 */

'use client';

import { useState, useMemo } from 'react';
import { Search, X, UserPlus } from 'lucide-react';
import { trpc } from '@/lib/trpc';

interface MemberSelectorProps {
  groupId: string;
  selectedUserIds: string[];
  onAdd: (userId: string) => void;
  onRemove: (userId: string) => void;
}

export function MemberSelector({
  groupId: _groupId,
  selectedUserIds,
  onAdd,
  onRemove,
}: MemberSelectorProps) {
  const [search, setSearch] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);

  // Get all members of the tenant
  const { data: membersData } = trpc.membership.list.useQuery({ limit: 100, offset: 0 });
  const members = membersData?.memberships;

  // Filter out already selected users and apply search
  const availableMembers = useMemo(() => {
    if (!members) return [];
    return members.filter((m) => {
      if (selectedUserIds.includes(m.user.id)) return false;
      if (!search) return true;
      const searchLower = search.toLowerCase();
      return (
        m.user?.name?.toLowerCase().includes(searchLower) ||
        m.user?.email?.toLowerCase().includes(searchLower)
      );
    });
  }, [members, selectedUserIds, search]);

  // Get selected member details
  const selectedMembers = useMemo(() => {
    if (!members) return [];
    return members.filter((m) => selectedUserIds.includes(m.user.id));
  }, [members, selectedUserIds]);

  return (
    <div className="space-y-3">
      {/* Selected Members */}
      {selectedMembers.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedMembers.map((member) => (
            <div
              key={member.user.id}
              className="flex items-center gap-2 px-3 py-1.5 bg-primary/10 text-primary rounded-full text-sm"
            >
              <span>{member.user?.name || member.user?.email}</span>
              <button
                type="button"
                onClick={() => onRemove(member.user.id)}
                className="hover:bg-primary/20 rounded-full p-0.5"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Search Input */}
      <div className="relative">
        <div className="flex items-center border rounded-md bg-background">
          <Search className="h-4 w-4 text-muted-foreground ml-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onFocus={() => setShowDropdown(true)}
            placeholder="Search members to add..."
            className="flex-1 px-3 py-2 bg-transparent focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="p-2 hover:bg-accent"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Dropdown */}
        {showDropdown && (
          <>
            <div
              className="fixed inset-0 z-10"
              onClick={() => setShowDropdown(false)}
            />
            <div className="absolute top-full left-0 right-0 mt-1 z-20 bg-card border rounded-md shadow-lg max-h-60 overflow-y-auto">
              {availableMembers.length === 0 ? (
                <div className="p-4 text-center text-muted-foreground text-sm">
                  {search ? 'No matching members found' : 'All members are already added'}
                </div>
              ) : (
                availableMembers.map((member) => (
                  <button
                    key={member.user.id}
                    type="button"
                    onClick={() => {
                      onAdd(member.user.id);
                      setSearch('');
                    }}
                    className="flex items-center gap-3 w-full px-4 py-2 hover:bg-accent text-left"
                  >
                    <div className="h-8 w-8 bg-primary/10 rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium text-primary">
                        {(member.user?.name || member.user?.email || '?').charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">
                        {member.user?.name || 'Unnamed User'}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {member.user?.email}
                      </p>
                    </div>
                    <UserPlus className="h-4 w-4 text-muted-foreground" />
                  </button>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
