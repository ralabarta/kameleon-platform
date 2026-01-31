/**
 * User Dialog Component
 *
 * Dialog for editing user information.
 * Fields: name, email, SuperAdmin status
 */

'use client';

import { useState, useEffect } from 'react';
import { X, User, Mail, Shield } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

interface UserData {
  id: string;
  name: string;
  email: string;
  isSuperAdmin: boolean;
}

interface UserDialogProps {
  user: UserData | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function UserDialog({ user, isOpen, onClose, onSuccess }: UserDialogProps) {
  const t = useTranslations('superadmin');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    isSuperAdmin: false,
  });

  const updateUser = trpc.superadmin.updateUser.useMutation({
    onSuccess: () => {
      toast.success(t('users.toast.updated'));
      onSuccess();
      onClose();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        isSuperAdmin: user.isSuperAdmin || false,
      });
    } else {
      setFormData({
        name: '',
        email: '',
        isSuperAdmin: false,
      });
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) return;

    await updateUser.mutateAsync({
      userId: user.id,
      name: formData.name,
      email: formData.email,
      isSuperAdmin: formData.isSuperAdmin,
    });
  };

  if (!isOpen || !user) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Dialog */}
      <div className="relative bg-card border rounded-lg shadow-xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">{t('users.dialog.editTitle')}</h2>
          <button onClick={onClose} className="p-1 hover:bg-accent rounded-md">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Name */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium mb-1">
              <User className="h-4 w-4" />
              {t('users.dialog.name')}
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border rounded-md bg-background"
              required
            />
          </div>

          {/* Email */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium mb-1">
              <Mail className="h-4 w-4" />
              {t('users.dialog.email')}
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 border rounded-md bg-background"
              required
            />
          </div>

          {/* SuperAdmin Checkbox */}
          <div className="border-t pt-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isSuperAdmin}
                onChange={(e) => setFormData({ ...formData, isSuperAdmin: e.target.checked })}
                className="h-4 w-4 rounded border-gray-300"
              />
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-amber-600" />
                <div>
                  <p className="text-sm font-medium">{t('users.dialog.isSuperAdmin')}</p>
                  <p className="text-xs text-muted-foreground">
                    {t('users.dialog.isSuperAdminHint')}
                  </p>
                </div>
              </div>
            </label>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium border rounded-md hover:bg-accent"
            >
              {t('users.dialog.cancel')}
            </button>
            <button
              type="submit"
              disabled={updateUser.isPending}
              className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
            >
              {updateUser.isPending ? t('users.dialog.saving') : t('users.dialog.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
