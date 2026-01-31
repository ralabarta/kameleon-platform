/**
 * Tenant General Settings Page
 *
 * Page for editing tenant basic configuration.
 */

'use client';

import { useState, useEffect } from 'react';
import { Settings, Save, AlertTriangle } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { AppShell } from '@/components/layout/app-shell';

export default function GeneralSettingsPage() {
  const t = useTranslations('settings');

  const [formData, setFormData] = useState({
    tenantName: '',
    tenantSlug: '',
    description: '',
    timezone: 'UTC',
    dateFormat: 'YYYY-MM-DD',
    timeFormat: 'HH:mm',
    allowSelfSignup: false,
    requireEmailVerification: true,
  });
  const [originalSlug, setOriginalSlug] = useState('');
  const [originalName, setOriginalName] = useState('');
  const [hasChanges, setHasChanges] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkParams, setCheckParams] = useState<{ name?: string; slug?: string }>({});

  const { data: settings, isLoading, refetch } = trpc.tenantSettings.getTenantSettings.useQuery();
  const { data: tenantInfo, refetch: refetchTenant } = trpc.tenant.getCurrent.useQuery();

  // Check availability with debouncing
  const { data: availabilityCheck } = trpc.tenant.checkTenantAvailability.useQuery(checkParams, {
    enabled: !!(checkParams.name || checkParams.slug),
    refetchOnWindowFocus: false,
  });

  // Debounce availability check
  useEffect(() => {
    const timer = setTimeout(() => {
      const nameChanged = formData.tenantName && formData.tenantName !== originalName;
      const slugChanged = formData.tenantSlug && formData.tenantSlug !== originalSlug;

      if (nameChanged || slugChanged) {
        setCheckParams({
          ...(nameChanged && { name: formData.tenantName }),
          ...(slugChanged && { slug: formData.tenantSlug }),
        });
      } else {
        setCheckParams({});
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [formData.tenantName, formData.tenantSlug, originalName, originalSlug]);

  const updateSettings = trpc.tenantSettings.updateTenantSettings.useMutation({
    onSuccess: () => {
      toast.success('Settings saved successfully');
      setHasChanges(false);
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const updateTenantInfo = trpc.tenant.updateTenantInfo.useMutation({
    onSuccess: (data) => {
      toast.success(data.message);
      setOriginalSlug(data.slug);
      refetchTenant();
      // If slug changed, notify user they need to navigate to new URL
      if (data.slug !== originalSlug) {
        toast.info(`Navigate to: http://${data.slug}.localhost:3000`);
      }
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  useEffect(() => {
    if (settings && tenantInfo) {
      setFormData({
        tenantName: tenantInfo.name || '',
        tenantSlug: tenantInfo.slug || '',
        description: settings.description || '',
        timezone: settings.timezone || 'UTC',
        dateFormat: settings.dateFormat || 'YYYY-MM-DD',
        timeFormat: settings.timeFormat || 'HH:mm',
        allowSelfSignup: settings.allowSelfSignup || false,
        requireEmailVerification: settings.requireEmailVerification ?? true,
      });
      setOriginalSlug(tenantInfo.slug || '');
      setOriginalName(tenantInfo.name || '');
      // Check if user is admin based on enabled modules or other criteria
      // For now, assume admin if we have settings access
      setIsAdmin(true);
    }
  }, [settings, tenantInfo]);

  const handleChange = (key: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Update tenant info (name/slug) if changed
    const nameChanged = formData.tenantName !== (tenantInfo?.name || '');
    const slugChanged = formData.tenantSlug !== originalSlug;

    // Check availability before submitting
    if (nameChanged && availabilityCheck && !availabilityCheck.nameAvailable) {
      toast.error('Tenant name is already taken');
      return;
    }

    if (slugChanged && availabilityCheck && !availabilityCheck.slugAvailable) {
      toast.error('Tenant slug is already taken');
      return;
    }

    if (nameChanged || slugChanged) {
      await updateTenantInfo.mutateAsync({
        ...(nameChanged && { name: formData.tenantName }),
        ...(slugChanged && { slug: formData.tenantSlug }),
      });
    }

    // Update other settings
    await updateSettings.mutateAsync({
      description: formData.description,
      timezone: formData.timezone,
      dateFormat: formData.dateFormat,
      timeFormat: formData.timeFormat,
      allowSelfSignup: formData.allowSelfSignup,
      requireEmailVerification: formData.requireEmailVerification,
    });
  };

  const slugChanged = formData.tenantSlug !== originalSlug;

  return (
    <AppShell>
      <div className="p-8">
        <div className="max-w-3xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <Settings className="h-7 w-7" />
                {t('general.title')}
              </h1>
              <p className="text-muted-foreground mt-1">{t('general.description')}</p>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-card border rounded-lg p-6 animate-pulse">
                  <div className="h-4 bg-muted rounded w-24 mb-4"></div>
                  <div className="h-10 bg-muted rounded w-full"></div>
                </div>
              ))}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Tenant Identity */}
              <div className="bg-card border rounded-lg p-6 space-y-4">
                <h2 className="text-lg font-semibold">Tenant Identity</h2>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    {t('general.tenantName')}
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={formData.tenantName}
                      onChange={(e) => handleChange('tenantName', e.target.value)}
                      disabled={!isAdmin}
                      className={`w-full px-3 py-2 border rounded-md pr-10 ${
                        isAdmin ? 'bg-background' : 'bg-muted text-muted-foreground'
                      } ${
                        formData.tenantName !== originalName && availabilityCheck
                          ? availabilityCheck.nameAvailable
                            ? 'border-green-500'
                            : 'border-red-500'
                          : ''
                      }`}
                      placeholder="Your organization name"
                    />
                    {isAdmin && formData.tenantName !== originalName && availabilityCheck && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        {availabilityCheck.nameAvailable ? (
                          <span className="text-green-500 text-xl">✓</span>
                        ) : (
                          <span className="text-red-500 text-xl">✗</span>
                        )}
                      </div>
                    )}
                  </div>
                  {isAdmin && formData.tenantName !== originalName && availabilityCheck && (
                    <p
                      className={`text-xs mt-1 ${availabilityCheck.nameAvailable ? 'text-green-600' : 'text-red-600'}`}
                    >
                      {availabilityCheck.nameAvailable
                        ? 'Name is available'
                        : 'Name is already taken'}
                    </p>
                  )}
                  {!isAdmin && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Only administrators can change the tenant name
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    {t('general.tenantSlug')}
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        value={formData.tenantSlug}
                        onChange={(e) =>
                          handleChange(
                            'tenantSlug',
                            e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')
                          )
                        }
                        disabled={!isAdmin}
                        className={`w-full px-3 py-2 border rounded-md pr-10 ${
                          isAdmin ? 'bg-background' : 'bg-muted text-muted-foreground'
                        } ${
                          formData.tenantSlug !== originalSlug && availabilityCheck
                            ? availabilityCheck.slugAvailable
                              ? 'border-green-500'
                              : 'border-red-500'
                            : ''
                        }`}
                        placeholder="your-organization"
                      />
                      {isAdmin && formData.tenantSlug !== originalSlug && availabilityCheck && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                          {availabilityCheck.slugAvailable ? (
                            <span className="text-green-500 text-xl">✓</span>
                          ) : (
                            <span className="text-red-500 text-xl">✗</span>
                          )}
                        </div>
                      )}
                    </div>
                    <span className="text-sm text-muted-foreground">.localhost:3000</span>
                  </div>
                  {isAdmin && formData.tenantSlug !== originalSlug && availabilityCheck && (
                    <p
                      className={`text-xs mt-1 ${availabilityCheck.slugAvailable ? 'text-green-600' : 'text-red-600'}`}
                    >
                      {availabilityCheck.slugAvailable
                        ? 'Slug is available'
                        : 'Slug is already taken'}
                    </p>
                  )}
                  {slugChanged && availabilityCheck?.slugAvailable && (
                    <div className="flex items-center gap-2 mt-2 text-yellow-600">
                      <AlertTriangle className="h-4 w-4" />
                      <span className="text-xs">
                        Changing the slug will change your workspace URL. You will need to navigate
                        to the new URL after saving.
                      </span>
                    </div>
                  )}
                  {!isAdmin && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Only administrators can change the tenant slug
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => handleChange('description', e.target.value)}
                    className="w-full px-3 py-2 border rounded-md bg-background min-h-[80px]"
                    rows={3}
                    placeholder="Brief description of your organization..."
                  />
                </div>
              </div>

              {/* Regional Settings */}
              <div className="bg-card border rounded-lg p-6 space-y-4">
                <h2 className="text-lg font-semibold">Regional Settings</h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      {t('general.timezone')}
                    </label>
                    <select
                      value={formData.timezone}
                      onChange={(e) => handleChange('timezone', e.target.value)}
                      className="w-full px-3 py-2 border rounded-md bg-background"
                    >
                      <option value="UTC">UTC</option>
                      <option value="America/New_York">Eastern Time (US)</option>
                      <option value="America/Chicago">Central Time (US)</option>
                      <option value="America/Denver">Mountain Time (US)</option>
                      <option value="America/Los_Angeles">Pacific Time (US)</option>
                      <option value="Europe/London">London</option>
                      <option value="Europe/Paris">Paris</option>
                      <option value="Europe/Madrid">Madrid</option>
                      <option value="Asia/Tokyo">Tokyo</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      {t('general.dateFormat')}
                    </label>
                    <select
                      value={formData.dateFormat}
                      onChange={(e) => handleChange('dateFormat', e.target.value)}
                      className="w-full px-3 py-2 border rounded-md bg-background"
                    >
                      <option value="YYYY-MM-DD">2024-12-15 (ISO)</option>
                      <option value="MM/DD/YYYY">12/15/2024 (US)</option>
                      <option value="DD/MM/YYYY">15/12/2024 (EU)</option>
                      <option value="DD.MM.YYYY">15.12.2024</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      {t('general.timeFormat')}
                    </label>
                    <select
                      value={formData.timeFormat}
                      onChange={(e) => handleChange('timeFormat', e.target.value)}
                      className="w-full px-3 py-2 border rounded-md bg-background"
                    >
                      <option value="HH:mm">24-hour (14:30)</option>
                      <option value="hh:mm A">12-hour (2:30 PM)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Registration Settings */}
              <div className="bg-card border rounded-lg p-6 space-y-4">
                <h2 className="text-lg font-semibold">Registration Settings</h2>

                <div className="space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.allowSelfSignup}
                      onChange={(e) => handleChange('allowSelfSignup', e.target.checked)}
                      className="w-4 h-4"
                    />
                    <div>
                      <span className="text-sm font-medium">Allow Self Signup</span>
                      <p className="text-xs text-muted-foreground">
                        Let users register themselves without an invitation
                      </p>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.requireEmailVerification}
                      onChange={(e) => handleChange('requireEmailVerification', e.target.checked)}
                      className="w-4 h-4"
                    />
                    <div>
                      <span className="text-sm font-medium">Require Email Verification</span>
                      <p className="text-xs text-muted-foreground">
                        New users must verify their email before accessing the platform
                      </p>
                    </div>
                  </label>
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
