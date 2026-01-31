/**
 * Group Dialog Component
 *
 * Dialog for creating and editing user groups.
 */

'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { ColorPicker } from '@/components/settings/color-picker';

interface GroupDialogProps {
  group?: { id: string; name: string; description?: string | null; color?: string | null } | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function GroupDialog({ group, isOpen, onClose, onSuccess }: GroupDialogProps) {
  const isEditing = !!group;

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#3b82f6',
  });

  const createGroup = trpc.userGroups.createGroup.useMutation({
    onSuccess: () => {
      toast.success('Group created successfully');
      onSuccess();
      onClose();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const updateGroup = trpc.userGroups.updateGroup.useMutation({
    onSuccess: () => {
      toast.success('Group updated successfully');
      onSuccess();
      onClose();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  useEffect(() => {
    if (group) {
      setFormData({
        name: group.name || '',
        description: group.description || '',
        color: group.color || '#3b82f6',
      });
    } else {
      setFormData({
        name: '',
        description: '',
        color: '#3b82f6',
      });
    }
  }, [group]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isEditing && group) {
      await updateGroup.mutateAsync({
        groupId: group.id,
        name: formData.name,
        description: formData.description || undefined,
        color: formData.color,
      });
    } else {
      await createGroup.mutateAsync({
        name: formData.name,
        description: formData.description || undefined,
        color: formData.color,
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Dialog */}
      <div className="relative bg-card border rounded-lg shadow-xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">
            {isEditing ? 'Edit Group' : 'Create Group'}
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-accent rounded-md">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Group Name */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Group Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border rounded-md bg-background"
              placeholder="e.g., Developers, Sales Team"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border rounded-md bg-background min-h-[80px]"
              placeholder="Brief description of this group..."
              rows={3}
            />
          </div>

          {/* Color */}
          <ColorPicker
            value={formData.color}
            onChange={(color) => setFormData({ ...formData, color })}
            label="Group Color"
          />

          {/* Preview */}
          <div className="pt-2">
            <label className="block text-sm font-medium mb-2">Preview</label>
            <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
              <div
                className="h-10 w-10 rounded-full flex items-center justify-center text-white font-bold"
                style={{ backgroundColor: formData.color }}
              >
                {formData.name.charAt(0).toUpperCase() || 'G'}
              </div>
              <div>
                <p className="font-medium">{formData.name || 'Group Name'}</p>
                <p className="text-sm text-muted-foreground">
                  {formData.description || 'No description'}
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium border rounded-md hover:bg-accent"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createGroup.isPending || updateGroup.isPending}
              className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
            >
              {createGroup.isPending || updateGroup.isPending
                ? 'Saving...'
                : isEditing
                ? 'Save Changes'
                : 'Create Group'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
