/**
 * User Preferences Page
 *
 * Page for users to manage their personal UI and notification preferences.
 */

'use client';

import { useState, useEffect } from 'react';
import { User, Save, Sun, Moon, Monitor, Bell, Layout } from 'lucide-react';
import { useTheme } from 'next-themes';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { useTranslations, useLocale } from 'next-intl';
import { ProfileShell } from '@/components/layout/profile-shell';

type Theme = 'light' | 'dark' | 'system';
type Locale = 'en' | 'es';

const themes: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

const languages: { value: Locale; label: string; flag: string }[] = [
  { value: 'en', label: 'English', flag: '🇺🇸' },
  { value: 'es', label: 'Español', flag: '🇪🇸' },
];

export default function PreferencesPage() {
  const t = useTranslations('settings');
  const currentLocale = useLocale() as Locale;
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  const [preferences, setPreferences] = useState({
    locale: 'en' as Locale,
    emailNotifications: true,
    pushNotifications: false,
    compactMode: false,
    sidebarOpen: true,
  });
  const [hasChanges, setHasChanges] = useState(false);

  const { data: userPreferences, isLoading, refetch } = trpc.userPreferences.getMyPreferences.useQuery();

  const updatePreferences = trpc.userPreferences.updateMyPreferences.useMutation({
    onSuccess: () => {
      toast.success('Preferences saved successfully');
      setHasChanges(false);
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // Initialize locale from current cookie value (via useLocale)
  useEffect(() => {
    setPreferences(prev => ({ ...prev, locale: currentLocale }));
  }, [currentLocale]);

  useEffect(() => {
    if (userPreferences) {
      setPreferences(prev => ({
        ...prev,
        // Don't override locale from DB - use cookie value
        emailNotifications: userPreferences.emailNotifications ?? true,
        pushNotifications: userPreferences.pushNotifications ?? false,
        compactMode: userPreferences.compactMode ?? false,
        sidebarOpen: userPreferences.sidebarOpen ?? true,
      }));
    }
  }, [userPreferences]);

  const handleThemeChange = (newTheme: Theme) => {
    setTheme(newTheme);
    updatePreferences.mutate({ theme: newTheme });
  };

  const handleLanguageChange = (newLocale: Locale) => {
    if (newLocale === currentLocale) return;
    
    // Update database
    updatePreferences.mutate({ locale: newLocale });
    
    // Set cookie and reload to apply
    document.cookie = `NEXT_LOCALE=${newLocale}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
    window.location.reload();
  };

  const handleChange = <K extends keyof typeof preferences>(
    key: K,
    value: (typeof preferences)[K]
  ) => {
    // For locale, use dedicated handler
    if (key === 'locale') {
      handleLanguageChange(value as Locale);
      return;
    }
    setPreferences((prev) => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const handleSavePreferences = async () => {
    await updatePreferences.mutateAsync({
      locale: preferences.locale,
      emailNotifications: preferences.emailNotifications,
      pushNotifications: preferences.pushNotifications,
      compactMode: preferences.compactMode,
      sidebarOpen: preferences.sidebarOpen,
    });
    
    // If locale changed, set cookie and reload to apply
    const currentCookie = document.cookie.match(/NEXT_LOCALE=([^;]+)/)?.[1];
    if (currentCookie !== preferences.locale) {
      document.cookie = `NEXT_LOCALE=${preferences.locale}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
      window.location.reload();
    }
  };

  if (!mounted || isLoading) {
    return (
      <ProfileShell>
        <div className="page-padding">
          <h1 className="text-xl sm:text-2xl font-bold mb-6">{t('preferences.title')}</h1>
          <div className="space-y-4 max-w-3xl mx-auto">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-card border rounded-lg p-4 sm:p-6 animate-pulse">
                <div className="h-4 bg-muted rounded w-24 mb-4"></div>
                <div className="h-12 bg-muted rounded w-full"></div>
              </div>
            ))}
          </div>
        </div>
      </ProfileShell>
    );
  }

  const currentTheme = (theme as Theme) || 'system';

  return (
    <ProfileShell>
      <div className="page-padding">
        <div className="max-w-3xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
                <User className="h-6 w-6 sm:h-7 sm:w-7" />
                {t('preferences.title')}
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground mt-1">
                {t('preferences.description')}
              </p>
            </div>
          </div>

          <div className="space-y-4 sm:space-y-6">
            {/* Appearance */}
            <div className="bg-card border rounded-lg p-4 sm:p-6">
              <h2 className="text-base sm:text-lg font-semibold mb-4 flex items-center gap-2">
                <Sun className="h-4 w-4 sm:h-5 sm:w-5" />
                {t('preferences.appearance')}
              </h2>

              {/* Theme Selection */}
              <div className="mb-4 sm:mb-6">
                <label className="block text-sm font-medium mb-2 sm:mb-3">
                  {t('preferences.theme')}
                </label>
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  {themes.map((themeOption) => {
                    const Icon = themeOption.icon;
                    const isSelected = currentTheme === themeOption.value;
                    return (
                      <button
                        key={themeOption.value}
                        onClick={() => handleThemeChange(themeOption.value)}
                        className={`flex-1 flex flex-col items-center gap-2 p-4 border-2 rounded-lg transition-colors ${
                          isSelected
                            ? 'border-primary bg-primary/5'
                            : 'border-muted hover:border-primary/50'
                        }`}
                      >
                        <Icon className={`h-6 w-6 ${isSelected ? 'text-primary' : 'text-muted-foreground'}`} />
                        <span className={`text-sm font-medium ${isSelected ? 'text-primary' : ''}`}>
                          {themeOption.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Language Selection */}
              <div>
                <label className="block text-sm font-medium mb-3">
                  {t('preferences.language')}
                </label>
                <div className="flex gap-3">
                  {languages.map((lang) => {
                    const isSelected = preferences.locale === lang.value;
                    return (
                      <button
                        key={lang.value}
                        onClick={() => handleChange('locale', lang.value)}
                        className={`flex-1 flex items-center justify-center gap-2 p-4 border-2 rounded-lg transition-colors ${
                          isSelected
                            ? 'border-primary bg-primary/5'
                            : 'border-muted hover:border-primary/50'
                        }`}
                      >
                        <span className="text-2xl">{lang.flag}</span>
                        <span className={`text-sm font-medium ${isSelected ? 'text-primary' : ''}`}>
                          {lang.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Notifications */}
            <div className="bg-card border rounded-lg p-4 sm:p-6">
              <h2 className="text-base sm:text-lg font-semibold mb-4 flex items-center gap-2">
                <Bell className="h-4 w-4 sm:h-5 sm:w-5" />
                {t('preferences.notifications')}
              </h2>

              <div className="space-y-4">
                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <span className="font-medium">{t('preferences.emailNotifications')}</span>
                    <p className="text-sm text-muted-foreground">
                      Receive notifications about activity via email
                    </p>
                  </div>
                  <div
                    onClick={() => handleChange('emailNotifications', !preferences.emailNotifications)}
                    className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${
                      preferences.emailNotifications ? 'bg-primary' : 'bg-muted'
                    }`}
                  >
                    <div
                      className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                        preferences.emailNotifications ? 'translate-x-5' : ''
                      }`}
                    />
                  </div>
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <span className="font-medium">{t('preferences.pushNotifications')}</span>
                    <p className="text-sm text-muted-foreground">
                      Receive push notifications in your browser
                    </p>
                  </div>
                  <div
                    onClick={() => handleChange('pushNotifications', !preferences.pushNotifications)}
                    className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${
                      preferences.pushNotifications ? 'bg-primary' : 'bg-muted'
                    }`}
                  >
                    <div
                      className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                        preferences.pushNotifications ? 'translate-x-5' : ''
                      }`}
                    />
                  </div>
                </label>
              </div>
            </div>

            {/* Display */}
            <div className="bg-card border rounded-lg p-4 sm:p-6">
              <h2 className="text-base sm:text-lg font-semibold mb-4 flex items-center gap-2">
                <Layout className="h-4 w-4 sm:h-5 sm:w-5" />
                {t('preferences.display')}
              </h2>

              <div className="space-y-4">
                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <span className="font-medium">{t('preferences.compactMode')}</span>
                    <p className="text-sm text-muted-foreground">
                      Use a more compact layout with smaller spacing
                    </p>
                  </div>
                  <div
                    onClick={() => handleChange('compactMode', !preferences.compactMode)}
                    className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${
                      preferences.compactMode ? 'bg-primary' : 'bg-muted'
                    }`}
                  >
                    <div
                      className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                        preferences.compactMode ? 'translate-x-5' : ''
                      }`}
                    />
                  </div>
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <span className="font-medium">{t('preferences.sidebarOpen')}</span>
                    <p className="text-sm text-muted-foreground">
                      Keep sidebar expanded by default
                    </p>
                  </div>
                  <div
                    onClick={() => handleChange('sidebarOpen', !preferences.sidebarOpen)}
                    className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${
                      preferences.sidebarOpen ? 'bg-primary' : 'bg-muted'
                    }`}
                  >
                    <div
                      className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                        preferences.sidebarOpen ? 'translate-x-5' : ''
                      }`}
                    />
                  </div>
                </label>
              </div>
            </div>

            {/* Save Button */}
            <div className="flex justify-end pt-2">
              <button
                onClick={handleSavePreferences}
                disabled={!hasChanges || updatePreferences.isPending}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {updatePreferences.isPending ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </ProfileShell>
  );
}
