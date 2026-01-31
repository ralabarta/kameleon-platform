'use client';

/**
 * Contact Form Component
 *
 * Modal form for creating and editing contacts.
 */

import { useState, useEffect } from 'react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { X, Building2, User, Loader2 } from 'lucide-react';

interface ContactFormProps {
  contactId: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function ContactForm({ contactId, onClose, onSuccess }: ContactFormProps) {
  const isEditing = Boolean(contactId);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    displayName: '',
    type: 'individual' as 'individual' | 'company',
    parentId: '',
    email: '',
    phone: '',
    mobile: '',
    website: '',
    street: '',
    street2: '',
    city: '',
    state: '',
    zip: '',
    country: '',
    taxId: '',
    jobTitle: '',
    department: '',
    internalNote: '',
  });

  // Fetch existing contact if editing
  const { data: existingContact, isLoading: isLoadingContact } =
    trpc.contacts.getById.useQuery(
      { contactId: contactId! },
      { enabled: Boolean(contactId) }
    );

  // Fetch companies for parent selection
  const { data: companiesData } = trpc.contacts.list.useQuery({
    type: 'company',
    isActive: true,
    limit: 100,
  });

  // Mutations
  const createMutation = trpc.contacts.create.useMutation({
    onSuccess: () => {
      toast.success('Contact created successfully');
      onSuccess();
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to create contact');
    },
  });

  const updateMutation = trpc.contacts.update.useMutation({
    onSuccess: () => {
      toast.success('Contact updated successfully');
      onSuccess();
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to update contact');
    },
  });

  // Populate form when editing
  useEffect(() => {
    if (existingContact) {
      setFormData({
        name: existingContact.name || '',
        displayName: existingContact.displayName || '',
        type: existingContact.type as 'individual' | 'company',
        parentId: existingContact.parentId || '',
        email: existingContact.email || '',
        phone: existingContact.phone || '',
        mobile: existingContact.mobile || '',
        website: existingContact.website || '',
        street: existingContact.street || '',
        street2: existingContact.street2 || '',
        city: existingContact.city || '',
        state: existingContact.state || '',
        zip: existingContact.zip || '',
        country: existingContact.country || '',
        taxId: existingContact.taxId || '',
        jobTitle: existingContact.jobTitle || '',
        department: existingContact.department || '',
        internalNote: existingContact.internalNote || '',
      });
    }
  }, [existingContact]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      name: formData.name,
      displayName: formData.displayName || undefined,
      type: formData.type,
      parentId: formData.parentId || undefined,
      email: formData.email || undefined,
      phone: formData.phone || undefined,
      mobile: formData.mobile || undefined,
      website: formData.website || undefined,
      street: formData.street || undefined,
      street2: formData.street2 || undefined,
      city: formData.city || undefined,
      state: formData.state || undefined,
      zip: formData.zip || undefined,
      country: formData.country || undefined,
      taxId: formData.taxId || undefined,
      jobTitle: formData.jobTitle || undefined,
      department: formData.department || undefined,
      internalNote: formData.internalNote || undefined,
    };

    if (isEditing && contactId) {
      updateMutation.mutate({ contactId, ...payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const companies = companiesData?.contacts?.filter((c) => c.id !== contactId) || [];

  // Only show loading when editing an existing contact
  if (isEditing && isLoadingContact) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-card rounded-lg p-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 overflow-y-auto p-4">
      <div className="bg-card border rounded-lg shadow-xl w-full max-w-2xl my-8 max-h-[calc(100vh-4rem)] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold text-foreground">
            {isEditing ? 'Edit Contact' : 'New Contact'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 space-y-6 overflow-y-auto flex-1">
          {/* Type Selection */}
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => setFormData((p) => ({ ...p, type: 'individual' }))}
              className={`flex-1 p-4 rounded-lg border-2 flex items-center justify-center gap-2 transition-colors ${
                formData.type === 'individual'
                  ? 'border-primary bg-primary/10'
                  : 'border-border hover:border-muted-foreground'
              }`}
            >
              <User className="h-5 w-5" />
              <span className="font-medium">Individual</span>
            </button>
            <button
              type="button"
              onClick={() => setFormData((p) => ({ ...p, type: 'company' }))}
              className={`flex-1 p-4 rounded-lg border-2 flex items-center justify-center gap-2 transition-colors ${
                formData.type === 'company'
                  ? 'border-primary bg-primary/10'
                  : 'border-border hover:border-muted-foreground'
              }`}
            >
              <Building2 className="h-5 w-5" />
              <span className="font-medium">Company</span>
            </button>
          </div>

          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1">
                Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {formData.type === 'individual' && (
              <div className="col-span-2">
                <label className="block text-sm font-medium mb-1">Company</label>
                <select
                  name="parentId"
                  value={formData.parentId}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">— None —</option>
                  {companies.map((company) => (
                    <option key={company.id} value={company.id}>
                      {company.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full px-3 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Phone</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="w-full px-3 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Mobile</label>
              <input
                type="tel"
                name="mobile"
                value={formData.mobile}
                onChange={handleChange}
                className="w-full px-3 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Website</label>
              <input
                type="url"
                name="website"
                value={formData.website}
                onChange={handleChange}
                placeholder="https://"
                className="w-full px-3 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {formData.type === 'individual' && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-1">Job Title</label>
                  <input
                    type="text"
                    name="jobTitle"
                    value={formData.jobTitle}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Department</label>
                  <input
                    type="text"
                    name="department"
                    value={formData.department}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </>
            )}

            {formData.type === 'company' && (
              <div className="col-span-2">
                <label className="block text-sm font-medium mb-1">Tax ID</label>
                <input
                  type="text"
                  name="taxId"
                  value={formData.taxId}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            )}
          </div>

          {/* Address */}
          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold text-muted-foreground mb-3">
              Address
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium mb-1">Street</label>
                <input
                  type="text"
                  name="street"
                  value={formData.street}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium mb-1">Street 2</label>
                <input
                  type="text"
                  name="street2"
                  value={formData.street2}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">City</label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">State/Province</label>
                <input
                  type="text"
                  name="state"
                  value={formData.state}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">ZIP/Postal Code</label>
                <input
                  type="text"
                  name="zip"
                  value={formData.zip}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Country</label>
                <input
                  type="text"
                  name="country"
                  value={formData.country}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
          </div>

          {/* Internal Note */}
          <div className="border-t pt-4">
            <label className="block text-sm font-medium mb-1">Internal Note</label>
            <textarea
              name="internalNote"
              value={formData.internalNote}
              onChange={handleChange}
              rows={3}
              className="w-full px-3 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border rounded-lg hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !formData.name.trim()}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
