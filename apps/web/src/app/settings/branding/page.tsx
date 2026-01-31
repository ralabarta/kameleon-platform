/**
 * Tenant Branding Settings Page
 *
 * Page for customizing tenant visual identity.
 */

'use client';

import { useState, useEffect } from 'react';
import { Palette, Save, Eye } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { AppShell } from '@/components/layout/app-shell';
import { ColorPicker } from '@/components/settings/color-picker';
import { LogoUpload } from '@/components/settings/logo-upload';

export default function BrandingSettingsPage() {
  const t = useTranslations('settings');

  const [formData, setFormData] = useState({
    logoUrl: null as string | null,
    faviconUrl: null as string | null,
    primaryColor: '#3b82f6',
    secondaryColor: '#8b5cf6',
  });
  const [hasChanges, setHasChanges] = useState(false);

  const { data: settings, isLoading, refetch } = trpc.tenantSettings.getTenantSettings.useQuery();

  const updateSettings = trpc.tenantSettings.updateTenantSettings.useMutation({
    onSuccess: () => {
      toast.success('Branding updated successfully');
      setHasChanges(false);
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  useEffect(() => {
    if (settings) {
      setFormData({
        logoUrl: settings.logoUrl || null,
        faviconUrl: settings.faviconUrl || null,
        primaryColor: settings.primaryColor || '#3b82f6',
        secondaryColor: settings.secondaryColor || '#8b5cf6',
      });
    }
  }, [settings]);

  const handleChange = <K extends keyof typeof formData>(
    key: K,
    value: typeof formData[K]
  ) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings.mutateAsync({
      logoUrl: formData.logoUrl ?? undefined,
      faviconUrl: formData.faviconUrl ?? undefined,
      primaryColor: formData.primaryColor,
      secondaryColor: formData.secondaryColor,
    });
  };

  return (
    <AppShell>
      <div className="p-8">
        <div className="max-w-3xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <Palette className="h-7 w-7" />
                {t('branding.title')}
              </h1>
              <p className="text-muted-foreground mt-1">
                {t('branding.description')}
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div key={i} className="bg-card border rounded-lg p-6 animate-pulse">
                  <div className="h-4 bg-muted rounded w-24 mb-4"></div>
                  <div className="h-32 bg-muted rounded w-full"></div>
                </div>
              ))}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Logo & Favicon */}
              <div className="bg-card border rounded-lg p-6 space-y-6">
                <h2 className="text-lg font-semibold">{t('branding.logos')}</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <LogoUpload
                    value={formData.logoUrl}
                    onChange={(url) => handleChange('logoUrl', url)}
                    label={t('branding.logo')}
                    description="Recommended: 200x200px, PNG with transparency"
                  />

                  <LogoUpload
                    value={formData.faviconUrl}
                    onChange={(url) => handleChange('faviconUrl', url)}
                    label={t('branding.favicon')}
                    description="Recommended: 32x32px or 64x64px, ICO or PNG"
                  />
                </div>
              </div>

              {/* Colors */}
              <div className="bg-card border rounded-lg p-6 space-y-6">
                <h2 className="text-lg font-semibold">{t('branding.colors')}</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <ColorPicker
                    value={formData.primaryColor}
                    onChange={(color) => handleChange('primaryColor', color)}
                    label={t('branding.primaryColor')}
                  />

                  <ColorPicker
                    value={formData.secondaryColor}
                    onChange={(color) => handleChange('secondaryColor', color)}
                    label={t('branding.secondaryColor')}
                  />
                </div>
              </div>

              {/* Preview */}
              <div className="bg-card border rounded-lg p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Eye className="h-5 w-5" />
                  <h2 className="text-lg font-semibold">{t('branding.preview')}</h2>
                </div>

                <div className="bg-muted rounded-lg p-6">
                  <div className="flex items-center gap-4 mb-4">
                    {formData.logoUrl ? (
                      <img
                        src={formData.logoUrl}
                        alt="Logo"
                        className="h-12 w-12 object-contain"
                      />
                    ) : (
                      <div className="h-12 w-12 bg-muted-foreground/20 rounded-lg flex items-center justify-center">
                        <span className="text-muted-foreground text-xs">Logo</span>
                      </div>
                    )}
                    <span className="text-xl font-bold">
                      Your Tenant
                    </span>
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      className="px-4 py-2 rounded-md text-white text-sm font-medium"
                      style={{ backgroundColor: formData.primaryColor }}
                    >
                      Primary Button
                    </button>
                    <button
                      type="button"
                      className="px-4 py-2 rounded-md text-white text-sm font-medium"
                      style={{ backgroundColor: formData.secondaryColor }}
                    >
                      Secondary Button
                    </button>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!hasChanges || updateSettings.isPending}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {updateSettings.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </AppShell>
  );
}
