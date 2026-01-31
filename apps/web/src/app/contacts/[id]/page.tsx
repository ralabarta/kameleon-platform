'use client';

/**
 * Contact Detail Page
 *
 * Displays a single contact with tabs for details, addresses, and notes.
 * Inspired by Odoo's contact form view.
 */

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Building2,
  User,
  Mail,
  Phone,
  Globe,
  MapPin,
  FileText,
  Edit,
  Archive,
  RotateCcw,
  Trash2,
  Loader2,
} from 'lucide-react';
import { ContactForm } from '@/components/contacts/contact-form';
import { TagManager } from '@/components/contacts/tag-manager';
import { AddressManager } from '@/components/contacts/address-manager';
import { NotesSection } from '@/components/contacts/notes-section';
import { AppShell } from '@/components/layout/app-shell';
import { useHasPermission } from '@/lib/permission-context';
import { PLATFORM_PERMISSIONS } from '@kameleon/platform-types';

type TabType = 'details' | 'addresses' | 'notes';

export default function ContactDetailPage() {
  const params = useParams();
  const router = useRouter();
  const t = useTranslations('common');
  const contactId = params.id as string;

  const [activeTab, setActiveTab] = useState<TabType>('details');
  const [isEditing, setIsEditing] = useState(false);

  // Permission checks
  const canEdit = useHasPermission(PLATFORM_PERMISSIONS.CONTACT_EDIT);
  const canDelete = useHasPermission(PLATFORM_PERMISSIONS.CONTACT_DELETE);

  // Fetch contact data
  const { data: contact, isLoading, refetch } = trpc.contacts.getById.useQuery(
    { contactId },
    { enabled: Boolean(contactId) }
  );

  // Mutations
  const archiveMutation = trpc.contacts.archive.useMutation({
    onSuccess: () => {
      toast.success('Contact archived');
      refetch();
    },
    onError: (error) => toast.error(error.message),
  });

  const restoreMutation = trpc.contacts.restore.useMutation({
    onSuccess: () => {
      toast.success('Contact restored');
      refetch();
    },
    onError: (error) => toast.error(error.message),
  });

  const deleteMutation = trpc.contacts.delete.useMutation({
    onSuccess: () => {
      toast.success('Contact deleted');
      router.push('/contacts');
    },
    onError: (error) => toast.error(error.message),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!contact) {
    return (
      <AppShell>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Contact not found</p>
          <button
            onClick={() => router.push('/contacts')}
            className="mt-4 text-primary hover:underline"
          >
            Back to contacts
          </button>
        </div>
      </AppShell>
    );
  }

  const tabs: { key: TabType; label: string; icon: React.ReactNode }[] = [
    { key: 'details', label: t('contacts.tabs.details', { fallback: 'Details' }), icon: <FileText className="h-4 w-4" /> },
    { key: 'addresses', label: t('contacts.tabs.addresses', { fallback: 'Addresses' }), icon: <MapPin className="h-4 w-4" /> },
    { key: 'notes', label: t('contacts.tabs.notes', { fallback: 'Notes' }), icon: <FileText className="h-4 w-4" /> },
  ];

  return (
    <AppShell>
      <div className="p-8 space-y-6">
      {/* Back Button */}
      <button
        onClick={() => router.push('/contacts')}
        className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to contacts
      </button>

      {/* Header Card */}
      <div className="bg-card border rounded-lg p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            {/* Avatar */}
            <div
              className={`h-16 w-16 rounded-full flex items-center justify-center ${
                contact.type === 'company'
                  ? 'bg-blue-100 text-blue-600'
                  : 'bg-green-100 text-green-600'
              }`}
            >
              {contact.type === 'company' ? (
                <Building2 className="h-8 w-8" />
              ) : (
                <User className="h-8 w-8" />
              )}
            </div>

            {/* Name & Info */}
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-foreground">{contact.name}</h1>
                {!contact.isActive && (
                  <span className="px-2 py-0.5 text-xs bg-yellow-100 text-yellow-800 rounded">
                    Archived
                  </span>
                )}
              </div>
              {contact.jobTitle && (
                <p className="text-muted-foreground">{contact.jobTitle}</p>
              )}
              {contact.parent && (
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <Building2 className="h-3 w-3" />
                  {contact.parent.name}
                </p>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {canEdit && (
              <button
                onClick={() => setIsEditing(true)}
                className="px-3 py-2 border rounded-lg hover:bg-muted transition-colors flex items-center gap-2"
              >
                <Edit className="h-4 w-4" />
                Edit
              </button>
            )}
            {canEdit && (contact.isActive ? (
              <button
                onClick={() => archiveMutation.mutate({ contactId })}
                disabled={archiveMutation.isPending}
                className="px-3 py-2 border border-yellow-300 text-yellow-700 rounded-lg hover:bg-yellow-50 transition-colors flex items-center gap-2"
              >
                <Archive className="h-4 w-4" />
                Archive
              </button>
            ) : (
              <button
                onClick={() => restoreMutation.mutate({ contactId })}
                disabled={restoreMutation.isPending}
                className="px-3 py-2 border border-green-300 text-green-700 rounded-lg hover:bg-green-50 transition-colors flex items-center gap-2"
              >
                <RotateCcw className="h-4 w-4" />
                Restore
              </button>
            ))}
            {canDelete && (
              <button
                onClick={() => {
                  if (confirm('Delete this contact permanently?')) {
                    deleteMutation.mutate({ contactId });
                  }
                }}
                disabled={deleteMutation.isPending}
                className="px-3 py-2 border border-red-300 text-red-700 rounded-lg hover:bg-red-50 transition-colors flex items-center gap-2"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            )}
          </div>
        </div>

        {/* Quick Info */}
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          {contact.email && (
            <a
              href={`mailto:${contact.email}`}
              className="flex items-center gap-2 text-sm text-primary hover:underline"
            >
              <Mail className="h-4 w-4" />
              {contact.email}
            </a>
          )}
          {contact.phone && (
            <a
              href={`tel:${contact.phone}`}
              className="flex items-center gap-2 text-sm text-foreground"
            >
              <Phone className="h-4 w-4 text-muted-foreground" />
              {contact.phone}
            </a>
          )}
          {contact.website && (
            <a
              href={contact.website}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm text-primary hover:underline"
            >
              <Globe className="h-4 w-4" />
              Website
            </a>
          )}
          {contact.city && (
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />
              {contact.city}, {contact.country}
            </span>
          )}
        </div>

        {/* Tags */}
        <div className="mt-4">
          <TagManager contactId={contactId} tags={contact.tags || []} onUpdate={refetch} />
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b">
        <div className="flex gap-4">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors ${
                activeTab === tab.key
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="bg-card border rounded-lg p-6">
        {activeTab === 'details' && (
          <div className="grid grid-cols-2 gap-6">
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-3">Contact Information</h3>
              <dl className="space-y-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Type</dt>
                  <dd className="text-sm capitalize">{contact.type}</dd>
                </div>
                {contact.displayName && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Display Name</dt>
                    <dd className="text-sm">{contact.displayName}</dd>
                  </div>
                )}
                {contact.mobile && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Mobile</dt>
                    <dd className="text-sm">{contact.mobile}</dd>
                  </div>
                )}
                {contact.department && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Department</dt>
                    <dd className="text-sm">{contact.department}</dd>
                  </div>
                )}
                {contact.taxId && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Tax ID</dt>
                    <dd className="text-sm">{contact.taxId}</dd>
                  </div>
                )}
              </dl>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-3">Primary Address</h3>
              {contact.street || contact.city ? (
                <address className="text-sm not-italic">
                  {contact.street && <p>{contact.street}</p>}
                  {contact.street2 && <p>{contact.street2}</p>}
                  {(contact.city || contact.state || contact.zip) && (
                    <p>
                      {contact.city}
                      {contact.state && `, ${contact.state}`}
                      {contact.zip && ` ${contact.zip}`}
                    </p>
                  )}
                  {contact.country && <p>{contact.country}</p>}
                </address>
              ) : (
                <p className="text-sm text-muted-foreground">No address specified</p>
              )}
            </div>

            {contact.internalNote && (
              <div className="col-span-2 border-t pt-4">
                <h3 className="text-sm font-semibold text-muted-foreground mb-2">Internal Note</h3>
                <p className="text-sm whitespace-pre-wrap">{contact.internalNote}</p>
              </div>
            )}

            {/* Children (if company) */}
            {contact.type === 'company' && contact.children && contact.children.length > 0 && (
              <div className="col-span-2 border-t pt-4">
                <h3 className="text-sm font-semibold text-muted-foreground mb-3">
                  Related Contacts ({contact.children.length})
                </h3>
                <div className="grid gap-2">
                  {contact.children.map((child) => (
                    <button
                      key={child.id}
                      onClick={() => router.push(`/contacts/${child.id}`)}
                      className="flex items-center gap-3 p-2 border rounded-lg hover:bg-muted transition-colors text-left"
                    >
                      <User className="h-5 w-5 text-muted-foreground" />
                      <span className="text-sm">{child.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'addresses' && (
          <AddressManager contactId={contactId} addresses={contact.addresses || []} onUpdate={refetch} />
        )}

        {activeTab === 'notes' && (
          <NotesSection contactId={contactId} notes={contact.notes || []} onUpdate={refetch} />
        )}
      </div>

      {/* Edit Modal */}
      {isEditing && (
        <ContactForm
          contactId={contactId}
          onClose={() => setIsEditing(false)}
          onSuccess={() => {
            setIsEditing(false);
            refetch();
          }}
        />
      )}
      </div>
    </AppShell>
  );
}
