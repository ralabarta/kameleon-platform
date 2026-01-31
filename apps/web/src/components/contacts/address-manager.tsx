'use client';

/**
 * Address Manager Component
 *
 * Displays and manages multiple addresses for a contact.
 */

import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { MapPin, Plus, Edit, Trash2, Check, Loader2 } from 'lucide-react';

interface Address {
  id: string;
  type: string;
  label: string | null;
  street: string | null;
  street2: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  country: string | null;
  isDefault: boolean;
}

interface AddressManagerProps {
  contactId: string;
  addresses: Address[];
  onUpdate: () => void;
}

const ADDRESS_TYPES = [
  { value: 'invoice', label: 'Invoice' },
  { value: 'delivery', label: 'Delivery' },
  { value: 'other', label: 'Other' },
];

export function AddressManager({ contactId, addresses, onUpdate }: AddressManagerProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    type: 'other',
    label: '',
    street: '',
    street2: '',
    city: '',
    state: '',
    zip: '',
    country: '',
    isDefault: false,
  });

  // Mutations
  const addMutation = trpc.contacts.addresses.add.useMutation({
    onSuccess: () => {
      toast.success('Address added');
      setIsAdding(false);
      resetForm();
      onUpdate();
    },
    onError: (error) => toast.error(error.message),
  });

  const updateMutation = trpc.contacts.addresses.update.useMutation({
    onSuccess: () => {
      toast.success('Address updated');
      setEditingId(null);
      resetForm();
      onUpdate();
    },
    onError: (error) => toast.error(error.message),
  });

  const deleteMutation = trpc.contacts.addresses.delete.useMutation({
    onSuccess: () => {
      toast.success('Address deleted');
      onUpdate();
    },
    onError: (error) => toast.error(error.message),
  });

  const resetForm = () => {
    setFormData({
      type: 'other',
      label: '',
      street: '',
      street2: '',
      city: '',
      state: '',
      zip: '',
      country: '',
      isDefault: false,
    });
  };

  const startEdit = (address: Address) => {
    setEditingId(address.id);
    setFormData({
      type: address.type,
      label: address.label || '',
      street: address.street || '',
      street2: address.street2 || '',
      city: address.city || '',
      state: address.state || '',
      zip: address.zip || '',
      country: address.country || '',
      isDefault: address.isDefault,
    });
  };

  const handleSave = () => {
    if (editingId) {
      updateMutation.mutate({
        addressId: editingId,
        contactId,
        type: formData.type as 'invoice' | 'delivery' | 'other',
        label: formData.label || undefined,
        street: formData.street || undefined,
        street2: formData.street2 || undefined,
        city: formData.city || undefined,
        state: formData.state || undefined,
        zip: formData.zip || undefined,
        country: formData.country || undefined,
        isDefault: formData.isDefault,
      });
    } else {
      addMutation.mutate({
        contactId,
        type: formData.type as 'invoice' | 'delivery' | 'other',
        label: formData.label || undefined,
        street: formData.street || undefined,
        street2: formData.street2 || undefined,
        city: formData.city || undefined,
        state: formData.state || undefined,
        zip: formData.zip || undefined,
        country: formData.country || undefined,
        isDefault: formData.isDefault,
      });
    }
  };

  const handleDelete = (addressId: string) => {
    if (confirm('Delete this address?')) {
      deleteMutation.mutate({ addressId, contactId });
    }
  };

  const isSubmitting = addMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-4">
      {/* Existing Addresses */}
      {addresses.length === 0 && !isAdding && (
        <p className="text-sm text-muted-foreground">No addresses added yet</p>
      )}

      <div className="grid gap-4">
        {addresses.map((address) =>
          editingId === address.id ? (
            <AddressForm
              key={address.id}
              formData={formData}
              setFormData={setFormData}
              onSave={handleSave}
              onCancel={() => {
                setEditingId(null);
                resetForm();
              }}
              isSubmitting={isSubmitting}
            />
          ) : (
            <div
              key={address.id}
              className="p-4 border rounded-lg flex items-start justify-between"
            >
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs px-2 py-0.5 bg-muted rounded capitalize">
                      {address.type}
                    </span>
                    {address.label && (
                      <span className="text-xs text-muted-foreground">{address.label}</span>
                    )}
                    {address.isDefault && (
                      <span className="text-xs px-2 py-0.5 bg-primary/10 text-primary rounded">
                        Default
                      </span>
                    )}
                  </div>
                  <address className="text-sm not-italic">
                    {address.street && <p>{address.street}</p>}
                    {address.street2 && <p>{address.street2}</p>}
                    {(address.city || address.state || address.zip) && (
                      <p>
                        {address.city}
                        {address.state && `, ${address.state}`}
                        {address.zip && ` ${address.zip}`}
                      </p>
                    )}
                    {address.country && <p>{address.country}</p>}
                  </address>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => startEdit(address)}
                  className="p-1.5 hover:bg-muted rounded transition-colors"
                >
                  <Edit className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(address.id)}
                  disabled={deleteMutation.isPending}
                  className="p-1.5 hover:bg-muted rounded transition-colors text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          )
        )}
      </div>

      {/* Add New Address */}
      {isAdding ? (
        <AddressForm
          formData={formData}
          setFormData={setFormData}
          onSave={handleSave}
          onCancel={() => {
            setIsAdding(false);
            resetForm();
          }}
          isSubmitting={isSubmitting}
        />
      ) : (
        <button
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 px-4 py-2 border border-dashed rounded-lg hover:border-foreground transition-colors text-sm"
        >
          <Plus className="h-4 w-4" />
          Add Address
        </button>
      )}
    </div>
  );
}

interface AddressFormProps {
  formData: {
    type: string;
    label: string;
    street: string;
    street2: string;
    city: string;
    state: string;
    zip: string;
    country: string;
    isDefault: boolean;
  };
  setFormData: React.Dispatch<React.SetStateAction<AddressFormProps['formData']>>;
  onSave: () => void;
  onCancel: () => void;
  isSubmitting: boolean;
}

function AddressForm({ formData, setFormData, onSave, onCancel, isSubmitting }: AddressFormProps) {
  return (
    <div className="p-4 border rounded-lg space-y-3 bg-muted/30">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium mb-1">Type</label>
          <select
            value={formData.type}
            onChange={(e) => setFormData((p) => ({ ...p, type: e.target.value }))}
            className="w-full px-3 py-1.5 text-sm border rounded bg-background"
          >
            {ADDRESS_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Label (optional)</label>
          <input
            type="text"
            value={formData.label}
            onChange={(e) => setFormData((p) => ({ ...p, label: e.target.value }))}
            placeholder="e.g., Headquarters"
            className="w-full px-3 py-1.5 text-sm border rounded bg-background"
          />
        </div>
        <div className="col-span-2">
          <label className="block text-xs font-medium mb-1">Street</label>
          <input
            type="text"
            value={formData.street}
            onChange={(e) => setFormData((p) => ({ ...p, street: e.target.value }))}
            className="w-full px-3 py-1.5 text-sm border rounded bg-background"
          />
        </div>
        <div className="col-span-2">
          <label className="block text-xs font-medium mb-1">Street 2</label>
          <input
            type="text"
            value={formData.street2}
            onChange={(e) => setFormData((p) => ({ ...p, street2: e.target.value }))}
            className="w-full px-3 py-1.5 text-sm border rounded bg-background"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">City</label>
          <input
            type="text"
            value={formData.city}
            onChange={(e) => setFormData((p) => ({ ...p, city: e.target.value }))}
            className="w-full px-3 py-1.5 text-sm border rounded bg-background"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">State/Province</label>
          <input
            type="text"
            value={formData.state}
            onChange={(e) => setFormData((p) => ({ ...p, state: e.target.value }))}
            className="w-full px-3 py-1.5 text-sm border rounded bg-background"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">ZIP</label>
          <input
            type="text"
            value={formData.zip}
            onChange={(e) => setFormData((p) => ({ ...p, zip: e.target.value }))}
            className="w-full px-3 py-1.5 text-sm border rounded bg-background"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Country</label>
          <input
            type="text"
            value={formData.country}
            onChange={(e) => setFormData((p) => ({ ...p, country: e.target.value }))}
            className="w-full px-3 py-1.5 text-sm border rounded bg-background"
          />
        </div>
        <div className="col-span-2">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={formData.isDefault}
              onChange={(e) => setFormData((p) => ({ ...p, isDefault: e.target.checked }))}
              className="rounded"
            />
            Set as default address
          </label>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 text-sm border rounded hover:bg-muted"
        >
          Cancel
        </button>
        <button
          onClick={onSave}
          disabled={isSubmitting}
          className="px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded flex items-center gap-1"
        >
          {isSubmitting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
          Save
        </button>
      </div>
    </div>
  );
}
