/**
 * Platform Settings Page
 *
 * SuperAdmin page for managing global platform settings.
 * Includes maintenance mode toggle and database backups.
 */

'use client';

import { useState, useEffect } from 'react';
import { Settings, Save, Globe, Search, Languages, AlertTriangle, Wrench } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { BackupSection } from '@/components/superadmin/backup-section';
import { StripeSettingsSection } from '@/components/superadmin/stripe-settings';

export default function PlatformSettingsPage() {
  const t = useTranslations('superadmin');

  const [settings, setSettings] = useState<Record<string, string>>({});
  const [hasChanges, setHasChanges] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState('');
  const [showMaintenanceConfirm, setShowMaintenanceConfirm] = useState(false);

  const { data: platformSettings, isLoading, refetch } = trpc.superadmin.getPlatformSettings.useQuery();
  const { data: maintenanceStatus, refetch: refetchMaintenance } = trpc.superadmin.getMaintenanceMode.useQuery();
  
  const updateSettings = trpc.superadmin.updatePlatformSettings.useMutation({
    onSuccess: () => {
      toast.success(t('settings.save'));
      setHasChanges(false);
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const setMaintenanceMode = trpc.superadmin.setMaintenanceMode.useMutation({
    onSuccess: (data) => {
      toast.success(data.enabled ? t('settings.maintenance.enabled') : t('settings.maintenance.disabled'));
      setShowMaintenanceConfirm(false);
      refetchMaintenance();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  useEffect(() => {
    if (platformSettings) {
      const settingsMap: Record<string, string> = {};
      platformSettings.forEach((s) => {
        settingsMap[s.key] = s.value;
      });
      setSettings(settingsMap);
    }
  }, [platformSettings]);

  useEffect(() => {
    if (maintenanceStatus?.message) {
      setMaintenanceMessage(maintenanceStatus.message);
    }
  }, [maintenanceStatus]);

  const handleChange = (key: string, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    // Convert settings to array of updates
    const updates = Object.entries(settings).map(([key, value]) => ({ key, value }));
    
    // Send all settings at once in the expected format
    await updateSettings.mutateAsync({ settings: updates });
  };

  const handleToggleMaintenance = () => {
    if (maintenanceStatus?.enabled) {
      // Disable immediately
      setMaintenanceMode.mutate({ enabled: false });
    } else {
      // Show confirmation for enabling
      setShowMaintenanceConfirm(true);
    }
  };

  const confirmEnableMaintenance = () => {
    setMaintenanceMode.mutate({ 
      enabled: true, 
      message: maintenanceMessage || t('settings.maintenance.defaultMessage') 
    });
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <h1 className="text-xl sm:text-2xl font-bold mb-6">{t('settings.title')}</h1>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-card border rounded-lg p-6 animate-pulse">
              <div className="h-4 bg-muted rounded w-24 mb-4"></div>
              <div className="h-10 bg-muted rounded w-full"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
            <Settings className="h-5 w-5 sm:h-7 sm:w-7" />
            {t('settings.title')}
          </h1>
          <p className="text-muted-foreground mt-1">
            {t('settings.description')}
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={!hasChanges || updateSettings.isPending}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {updateSettings.isPending ? t('settings.saving') : t('settings.save')}
        </button>
      </div>

      <div className="space-y-6">
        {/* Maintenance Mode Section */}
        <div className={`bg-card border rounded-lg ${maintenanceStatus?.enabled ? 'border-orange-500' : ''}`}>
          <div className={`p-4 border-b flex items-center gap-2 ${maintenanceStatus?.enabled ? 'bg-orange-50 dark:bg-orange-950/30' : ''}`}>
            <Wrench className={`h-5 w-5 ${maintenanceStatus?.enabled ? 'text-orange-500' : 'text-primary'}`} />
            <h2 className="text-lg font-semibold">{t('settings.maintenance.title')}</h2>
            {maintenanceStatus?.enabled && (
              <span className="ml-auto px-2 py-1 text-xs bg-orange-500 text-white rounded-full">
                {t('settings.maintenance.active')}
              </span>
            )}
          </div>
          <div className="p-6 space-y-4">
            <p className="text-sm text-muted-foreground">
              {t('settings.maintenance.description')}
            </p>
            
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <p className="font-medium">{t('settings.maintenance.modeLabel')}</p>
                <p className="text-sm text-muted-foreground">
                  {maintenanceStatus?.enabled 
                    ? t('settings.maintenance.currentlyEnabled') 
                    : t('settings.maintenance.currentlyDisabled')
                  }
                </p>
              </div>
              <button
                onClick={handleToggleMaintenance}
                disabled={setMaintenanceMode.isPending}
                className={`relative w-14 h-7 rounded-full transition-colors ${
                  maintenanceStatus?.enabled
                    ? 'bg-orange-500 hover:bg-orange-600'
                    : 'bg-gray-300 dark:bg-gray-600 hover:bg-gray-400'
                }`}
              >
                <div
                  className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                    maintenanceStatus?.enabled ? 'translate-x-8' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Warning Box */}
            <div className="p-4 bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 rounded-lg">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-orange-600 dark:text-orange-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-orange-900 dark:text-orange-100">
                    {t('settings.maintenance.warningTitle')}
                  </p>
                  <p className="text-sm text-orange-700 dark:text-orange-300 mt-1">
                    {t('settings.maintenance.warningDescription')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* General Settings */}
        <div className="bg-card border rounded-lg">
          <div className="p-4 border-b flex items-center gap-2">
            <Globe className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">{t('settings.general.title')}</h2>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                {t('settings.general.platformName')}
              </label>
              <input
                type="text"
                value={settings.platform_name || ''}
                onChange={(e) => handleChange('platform_name', e.target.value)}
                className="w-full px-3 py-2 border rounded-md bg-background"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {t('settings.general.platformNameHint')}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {t('settings.general.platformDescription')}
              </label>
              <textarea
                value={settings.platform_description || ''}
                onChange={(e) => handleChange('platform_description', e.target.value)}
                className="w-full px-3 py-2 border rounded-md bg-background min-h-[80px]"
                rows={3}
              />
            </div>
          </div>
        </div>

        {/* SEO Settings */}
        <div className="bg-card border rounded-lg">
          <div className="p-4 border-b flex items-center gap-2">
            <Search className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">{t('settings.seo.title')}</h2>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                {t('settings.seo.seoTitle')}
              </label>
              <input
                type="text"
                value={settings.seo_title || ''}
                onChange={(e) => handleChange('seo_title', e.target.value)}
                className="w-full px-3 py-2 border rounded-md bg-background"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {t('settings.seo.seoTitleHint')}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {t('settings.seo.seoDescription')}
              </label>
              <textarea
                value={settings.seo_description || ''}
                onChange={(e) => handleChange('seo_description', e.target.value)}
                className="w-full px-3 py-2 border rounded-md bg-background"
                rows={2}
              />
              <p className="text-xs text-muted-foreground mt-1">
                {t('settings.seo.seoDescriptionHint')}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {t('settings.seo.faviconUrl')}
              </label>
              <input
                type="text"
                value={settings.favicon_url || ''}
                onChange={(e) => handleChange('favicon_url', e.target.value)}
                className="w-full px-3 py-2 border rounded-md bg-background"
                placeholder="/favicon.ico"
              />
            </div>
          </div>
        </div>

        {/* Localization Settings */}
        <div className="bg-card border rounded-lg">
          <div className="p-4 border-b flex items-center gap-2">
            <Languages className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">{t('settings.localization.title')}</h2>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                {t('settings.localization.defaultLocale')}
              </label>
              <select
                value={settings.default_locale || 'en'}
                onChange={(e) => handleChange('default_locale', e.target.value)}
                className="w-full px-3 py-2 border rounded-md bg-background"
              >
                <option value="en">English</option>
                <option value="es">Spanish (Español)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {t('settings.localization.supportedLocales')}
              </label>
              <input
                type="text"
                value={settings.supported_locales || '["en", "es"]'}
                onChange={(e) => handleChange('supported_locales', e.target.value)}
                className="w-full px-3 py-2 border rounded-md bg-background"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {t('settings.localization.supportedLocalesHint')}
              </p>
            </div>
          </div>
        </div>

        {/* Database Backups Section */}
        <BackupSection />

        {/* Stripe Configuration Section */}
        <StripeSettingsSection />
      </div>

      {/* Unsaved changes indicator */}
      {hasChanges && (
        <div className="fixed bottom-6 right-6 bg-card border rounded-lg shadow-lg p-4 flex items-center gap-4">
          <span className="text-sm">{t('settings.unsavedChanges')}</span>
          <button
            onClick={handleSave}
            disabled={updateSettings.isPending}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 text-sm"
          >
            {updateSettings.isPending ? t('settings.saving') : t('settings.saveChanges')}
          </button>
        </div>
      )}

      {/* Maintenance Mode Confirmation Dialog */}
      {showMaintenanceConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-card border rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                <AlertTriangle className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
              <h3 className="text-lg font-semibold">{t('settings.maintenance.confirmTitle')}</h3>
            </div>
            
            <p className="text-muted-foreground mb-4">
              {t('settings.maintenance.confirmDescription')}
            </p>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">
                {t('settings.maintenance.messageLabel')}
              </label>
              <textarea
                value={maintenanceMessage}
                onChange={(e) => setMaintenanceMessage(e.target.value)}
                className="w-full px-3 py-2 border rounded-md bg-background"
                rows={2}
                placeholder={t('settings.maintenance.messagePlaceholder')}
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowMaintenanceConfirm(false)}
                className="px-4 py-2 border rounded-md hover:bg-accent"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={confirmEnableMaintenance}
                disabled={setMaintenanceMode.isPending}
                className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700"
              >
                {setMaintenanceMode.isPending ? t('settings.saving') : t('settings.maintenance.enableButton')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
