'use client';

/**
 * Tag Manager Component
 *
 * Displays and manages tags for a contact.
 */

import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { Tag, Plus, X, Loader2 } from 'lucide-react';

interface ContactTag {
  id: string;
  name: string;
  color: string | null;
}

interface TagManagerProps {
  contactId: string;
  tags: { tag: ContactTag }[];
  onUpdate: () => void;
}

export function TagManager({ contactId, tags, onUpdate }: TagManagerProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [selectedTagId, setSelectedTagId] = useState('');

  // Fetch all available tags
  const { data: allTags } = trpc.contacts.tags.list.useQuery();

  // Mutations
  const assignMutation = trpc.contacts.tags.assign.useMutation({
    onSuccess: () => {
      toast.success('Tag added');
      setIsAdding(false);
      setSelectedTagId('');
      onUpdate();
    },
    onError: (error) => toast.error(error.message),
  });

  const removeMutation = trpc.contacts.tags.remove.useMutation({
    onSuccess: () => {
      toast.success('Tag removed');
      onUpdate();
    },
    onError: (error) => toast.error(error.message),
  });

  const existingTagIds = tags.map((t) => t.tag.id);
  const availableTags = allTags?.filter((t) => !existingTagIds.includes(t.id)) || [];

  const handleAssign = () => {
    if (selectedTagId) {
      assignMutation.mutate({ contactId, tagId: selectedTagId });
    }
  };

  const handleRemove = (tagId: string) => {
    removeMutation.mutate({ contactId, tagId });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Tag className="h-4 w-4 text-muted-foreground" />
      
      {/* Existing Tags */}
      {tags.map(({ tag }) => (
        <span
          key={tag.id}
          className="inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full group"
          style={{
            backgroundColor: tag.color ? `${tag.color}20` : '#e5e7eb',
            color: tag.color || '#374151',
          }}
        >
          {tag.name}
          <button
            onClick={() => handleRemove(tag.id)}
            className="opacity-0 group-hover:opacity-100 transition-opacity hover:text-red-600"
            disabled={removeMutation.isPending}
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}

      {/* Add Tag */}
      {isAdding ? (
        <div className="flex items-center gap-1">
          <select
            value={selectedTagId}
            onChange={(e) => setSelectedTagId(e.target.value)}
            className="text-xs border rounded px-2 py-1 bg-background"
          >
            <option value="">Select tag...</option>
            {availableTags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.name}
              </option>
            ))}
          </select>
          <button
            onClick={handleAssign}
            disabled={!selectedTagId || assignMutation.isPending}
            className="px-2 py-1 text-xs bg-primary text-primary-foreground rounded disabled:opacity-50"
          >
            {assignMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Add'}
          </button>
          <button
            onClick={() => setIsAdding(false)}
            className="px-2 py-1 text-xs border rounded hover:bg-muted"
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          onClick={() => setIsAdding(true)}
          className="inline-flex items-center gap-1 px-2 py-0.5 text-xs text-muted-foreground hover:text-foreground border border-dashed rounded-full hover:border-foreground transition-colors"
        >
          <Plus className="h-3 w-3" />
          Add tag
        </button>
      )}
    </div>
  );
}
