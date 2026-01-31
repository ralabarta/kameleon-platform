'use client';

/**
 * Contacts List Component
 *
 * Displays a table of contacts with:
 * - Pagination
 * - Actions menu with smart positioning
 * - Confirm dialogs for destructive actions
 * 
 * Based on SuperAdmin TenantsList pattern.
 */

import { useState } from 'react';
import Link from 'next/link';
import {
  User,
  Building2,
  Mail,
  Phone,
  MoreVertical,
  Edit,
  Eye,
  Archive,
  RotateCcw,
  Trash2,
  AlertTriangle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Tag,
} from 'lucide-react';
import { trpc, RouterOutputs } from '@/lib/trpc';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useHasPermission } from '@/lib/permission-context';
import { PLATFORM_PERMISSIONS } from '@kameleon/platform-types';

// Use API-inferred type instead of manual interface
type Contact = RouterOutputs['contacts']['list']['contacts'][number];

interface ContactsListProps {
  contacts: Contact[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  isLoading: boolean;
  onEdit: (contactId: string) => void;
  onRefresh: () => void;
  onPageChange: (page: number) => void;
}

export function ContactsList({
  contacts,
  total,
  page,
  pageSize,
  totalPages,
  isLoading,
  onEdit,
  onRefresh,
  onPageChange,
}: ContactsListProps) {
  const t = useTranslations();

  // Permission checks
  const canEdit = useHasPermission(PLATFORM_PERMISSIONS.CONTACT_EDIT);
  const canDelete = useHasPermission(PLATFORM_PERMISSIONS.CONTACT_DELETE);

  // Menu state
  const [actionMenuId, setActionMenuId] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ top: number; right: number }>({ top: 0, right: 0 });
  const [confirmAction, setConfirmAction] = useState<{
    contactId: string;
    contactName: string;
    action: 'archive' | 'restore' | 'delete';
  } | null>(null);

  // Mutations
  const archiveMutation = trpc.contacts.archive.useMutation({
    onSuccess: () => {
      toast.success(t('contacts.actions.archived'));
      onRefresh();
    },
    onError: (error) => toast.error(error.message),
  });

  const restoreMutation = trpc.contacts.restore.useMutation({
    onSuccess: () => {
      toast.success(t('contacts.actions.restored'));
      onRefresh();
    },
    onError: (error) => toast.error(error.message),
  });

  const deleteMutation = trpc.contacts.delete.useMutation({
    onSuccess: () => {
      toast.success(t('contacts.actions.deleted'));
      onRefresh();
    },
    onError: (error) => toast.error(error.message),
  });

  const handleAction = (contactId: string, contactName: string, action: 'archive' | 'restore' | 'delete') => {
    setConfirmAction({ contactId, contactName, action });
    setActionMenuId(null);
  };

  const confirmAndExecute = async () => {
    if (!confirmAction) return;

    if (confirmAction.action === 'archive') {
      await archiveMutation.mutateAsync({ contactId: confirmAction.contactId });
    } else if (confirmAction.action === 'restore') {
      await restoreMutation.mutateAsync({ contactId: confirmAction.contactId });
    } else if (confirmAction.action === 'delete') {
      await deleteMutation.mutateAsync({ contactId: confirmAction.contactId });
    }

    setConfirmAction(null);
  };

  const isPending = archiveMutation.isPending || restoreMutation.isPending || deleteMutation.isPending;

  return (
    <div>
      {/* Table */}
      <div className="bg-card border rounded-lg">
        <div className="table-responsive">
        <table className="w-full">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium">{t('contacts.fields.name')}</th>
              <th className="px-4 py-3 text-left text-sm font-medium">{t('contacts.fields.email')}</th>
              <th className="px-4 py-3 text-left text-sm font-medium">{t('contacts.fields.phone')}</th>
              <th className="px-4 py-3 text-left text-sm font-medium">{t('contacts.fields.city')}</th>
              <th className="px-4 py-3 text-left text-sm font-medium">{t('labels.status')}</th>
              <th className="px-4 py-3 text-left text-sm font-medium">{t('labels.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2" />
                  {t('labels.loading')}
                </td>
              </tr>
            ) : contacts.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  <User className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="font-medium">{t('contacts.empty')}</p>
                  <p className="text-sm">{t('contacts.createFirst')}</p>
                </td>
              </tr>
            ) : (
              contacts.map((contact) => (
                <tr key={contact.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {contact.type === 'company' ? (
                        <Building2 className="h-5 w-5 text-blue-500" />
                      ) : (
                        <User className="h-5 w-5 text-green-500" />
                      )}
                      <div>
                        <Link
                          href={`/contacts/${contact.id}`}
                          className="font-medium hover:text-primary hover:underline"
                        >
                          {contact.displayName || contact.name}
                        </Link>
                        {contact.parent && (
                          <p className="text-xs text-muted-foreground">{contact.parent.name}</p>
                        )}
                        {contact.tags && contact.tags.length > 0 && (
                          <div className="flex gap-1 mt-1">
                            {contact.tags.slice(0, 3).map((tagEntry) => (
                              <span
                                key={tagEntry.id}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 text-xs rounded"
                                style={{
                                  backgroundColor: tagEntry.tag.color ? `${tagEntry.tag.color}20` : '#e5e5e5',
                                  color: tagEntry.tag.color || '#666',
                                }}
                              >
                                <Tag className="h-2.5 w-2.5" />
                                {tagEntry.tag.name}
                              </span>
                            ))}
                            {contact.tags.length > 3 && (
                              <span className="text-xs text-muted-foreground">+{contact.tags.length - 3}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {contact.email && (
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Mail className="h-3 w-3" />
                        {contact.email}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {(contact.phone || contact.mobile) && (
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Phone className="h-3 w-3" />
                        {contact.phone || contact.mobile}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    {contact.city || '-'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        contact.isActive
                          ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                          : 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400'
                      }`}
                    >
                      {contact.isActive ? t('contacts.filters.active') : t('contacts.filters.archived')}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="relative flex justify-end">
                      <button
                        onClick={(e) => {
                          const btn = e.currentTarget;
                          const rect = btn.getBoundingClientRect();
                          setMenuPosition({
                            top: rect.bottom + 4,
                            right: window.innerWidth - rect.right,
                          });
                          setActionMenuId(actionMenuId === contact.id ? null : contact.id);
                        }}
                        className="p-2 hover:bg-accent rounded-md"
                      >
                        <MoreVertical className="h-4 w-4" />
                      </button>

                      {actionMenuId === contact.id && (
                        <>
                          <div
                            className="fixed inset-0 z-40"
                            onClick={() => setActionMenuId(null)}
                          />
                          <div
                            className="fixed z-50 bg-card border rounded-md shadow-lg py-1 min-w-[160px]"
                            style={{
                              top: menuPosition.top,
                              right: menuPosition.right,
                            }}
                          >
                            <Link
                              href={`/contacts/${contact.id}`}
                              onClick={() => setActionMenuId(null)}
                              className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent"
                            >
                              <Eye className="h-4 w-4" />
                              {t('contacts.actions.view')}
                            </Link>
                            {canEdit && (
                              <button
                                onClick={() => {
                                  onEdit(contact.id);
                                  setActionMenuId(null);
                                }}
                                className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent"
                              >
                                <Edit className="h-4 w-4" />
                                {t('contacts.actions.edit')}
                              </button>
                            )}
                            {canEdit && <div className="my-1 border-t" />}
                            {canEdit && (contact.isActive ? (
                              <button
                                onClick={() => handleAction(contact.id, contact.name, 'archive')}
                                className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent text-orange-600"
                              >
                                <Archive className="h-4 w-4" />
                                {t('contacts.actions.archive')}
                              </button>
                            ) : (
                              <button
                                onClick={() => handleAction(contact.id, contact.name, 'restore')}
                                className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent text-green-600"
                              >
                                <RotateCcw className="h-4 w-4" />
                                {t('contacts.actions.restore')}
                              </button>
                            ))}
                            {canDelete && (
                              <button
                                onClick={() => handleAction(contact.id, contact.name, 'delete')}
                                className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-accent text-red-600"
                              >
                                <Trash2 className="h-4 w-4" />
                                {t('contacts.actions.delete')}
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>

        {/* Pagination */}
        {total > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t bg-muted/30">
            <div className="text-sm text-muted-foreground">
              {t('pagination.showing')} {(page - 1) * pageSize + 1} {t('pagination.to')}{' '}
              {Math.min(page * pageSize, total)} {t('pagination.of')} {total} {t('pagination.results')}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onPageChange(page - 1)}
                disabled={page === 1}
                className="p-2 hover:bg-accent rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-sm">
                {t('pagination.page')} {page} {t('pagination.of')} {totalPages}
              </span>
              <button
                onClick={() => onPageChange(page + 1)}
                disabled={page >= totalPages}
                className="p-2 hover:bg-accent rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Confirmation Dialog */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setConfirmAction(null)} />
          <div className="relative bg-card border rounded-lg shadow-xl p-6 max-w-md mx-4">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="h-6 w-6 text-amber-500" />
              <h3 className="text-lg font-semibold">
                {confirmAction.action === 'archive' && t('messages.confirmArchive')}
                {confirmAction.action === 'restore' && t('messages.confirmRestore')}
                {confirmAction.action === 'delete' && t('messages.confirmDelete')}
              </h3>
            </div>
            <p className="text-muted-foreground mb-6">
              {t('messages.confirmAction', { name: confirmAction.contactName })}
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 text-sm border rounded-md hover:bg-accent"
              >
                {t('buttons.cancel')}
              </button>
              <button
                onClick={confirmAndExecute}
                disabled={isPending}
                className={`px-4 py-2 text-sm rounded-md text-white ${
                  confirmAction.action === 'delete'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-primary hover:bg-primary/90'
                } disabled:opacity-50`}
              >
                {t('buttons.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
