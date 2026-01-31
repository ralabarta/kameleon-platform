'use client';

/**
 * Notes Section Component
 *
 * Displays and manages notes for a contact with pinning support.
 */

import { useState } from 'react';
import { trpc, RouterOutputs } from '@/lib/trpc';
import { toast } from 'sonner';
import { FileText, Plus, Pin, PinOff, Trash2, Loader2 } from 'lucide-react';

// Simple time ago formatter (no date-fns needed)
function formatTimeAgo(date: Date): string {
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  const years = Math.floor(days / 365);
  return `${years}y ago`;
}

// Use API-inferred type - contact.notes is an array of these
type Note = NonNullable<RouterOutputs['contacts']['getById']>['notes'] extends (infer T)[] | undefined ? T : never;

interface NotesSectionProps {
  contactId: string;
  notes: Note[];
  onUpdate: () => void;
}

export function NotesSection({ contactId, notes, onUpdate }: NotesSectionProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newNote, setNewNote] = useState('');

  // Mutations
  const addMutation = trpc.contacts.notes.add.useMutation({
    onSuccess: () => {
      toast.success('Note added');
      setIsAdding(false);
      setNewNote('');
      onUpdate();
    },
    onError: (error) => toast.error(error.message),
  });

  const updateMutation = trpc.contacts.notes.update.useMutation({
    onSuccess: () => {
      toast.success('Note updated');
      onUpdate();
    },
    onError: (error) => toast.error(error.message),
  });

  const deleteMutation = trpc.contacts.notes.delete.useMutation({
    onSuccess: () => {
      toast.success('Note deleted');
      onUpdate();
    },
    onError: (error) => toast.error(error.message),
  });

  const handleAdd = () => {
    if (newNote.trim()) {
      addMutation.mutate({ contactId, content: newNote.trim() });
    }
  };

  const handleTogglePin = (note: Note) => {
    updateMutation.mutate({
      noteId: note.id,
      contactId,
      isPinned: !note.isPinned,
    });
  };

  const handleDelete = (noteId: string) => {
    if (confirm('Delete this note?')) {
      deleteMutation.mutate({ noteId, contactId });
    }
  };

  // Sort: pinned first, then by date descending
  const sortedNotes = [...notes].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <div className="space-y-4">
      {/* Add Note */}
      {isAdding ? (
        <div className="p-4 border rounded-lg space-y-3 bg-muted/30">
          <textarea
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Write a note..."
            rows={3}
            className="w-full px-3 py-2 text-sm border rounded bg-background resize-none focus:outline-none focus:ring-2 focus:ring-primary"
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <button
              onClick={() => {
                setIsAdding(false);
                setNewNote('');
              }}
              className="px-3 py-1.5 text-sm border rounded hover:bg-muted"
            >
              Cancel
            </button>
            <button
              onClick={handleAdd}
              disabled={!newNote.trim() || addMutation.isPending}
              className="px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded flex items-center gap-1 disabled:opacity-50"
            >
              {addMutation.isPending ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Plus className="h-3 w-3" />
              )}
              Add Note
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 px-4 py-2 border border-dashed rounded-lg hover:border-foreground transition-colors text-sm w-full justify-center"
        >
          <Plus className="h-4 w-4" />
          Add Note
        </button>
      )}

      {/* Notes List */}
      {sortedNotes.length === 0 && !isAdding && (
        <div className="text-center py-8">
          <FileText className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
          <p className="text-sm text-muted-foreground">No notes yet</p>
        </div>
      )}

      <div className="space-y-3">
        {sortedNotes.map((note) => (
          <div
            key={note.id}
            className={`p-4 border rounded-lg ${
              note.isPinned ? 'bg-yellow-50 border-yellow-200 dark:bg-yellow-900/10 dark:border-yellow-800' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <p className="text-sm whitespace-pre-wrap">{note.content}</p>
                <p className="text-xs text-muted-foreground mt-2">
                  {formatTimeAgo(new Date(note.createdAt))}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleTogglePin(note)}
                  disabled={updateMutation.isPending}
                  className={`p-1.5 rounded transition-colors ${
                    note.isPinned
                      ? 'text-yellow-600 hover:bg-yellow-100'
                      : 'text-muted-foreground hover:bg-muted'
                  }`}
                  title={note.isPinned ? 'Unpin' : 'Pin'}
                >
                  {note.isPinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                </button>
                <button
                  onClick={() => handleDelete(note.id)}
                  disabled={deleteMutation.isPending}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
