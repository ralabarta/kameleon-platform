/**
 * i18n Configuration
 *
 * Configuration for next-intl internationalization.
 * Loads messages based on the NEXT_LOCALE cookie.
 */

import { getRequestConfig } from 'next-intl/server';
import { cookies } from 'next/headers';

// Supported locales
export const locales = ['en', 'es'] as const;
export type Locale = (typeof locales)[number];

// Default locale
export const defaultLocale: Locale = 'en';

export default getRequestConfig(async () => {
  // Read locale from cookie (set by LanguageSwitcher)
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get('NEXT_LOCALE')?.value;

  // Validate and use the locale
  const locale =
    localeCookie && locales.includes(localeCookie as Locale)
      ? (localeCookie as Locale)
      : defaultLocale;

  return {
    locale,
    messages: {
      ...(await import(`../locales/${locale}/common.json`)).default,
      settings: (await import(`../locales/${locale}/settings.json`)).default,
      superadmin: (await import(`../locales/${locale}/superadmin.json`)).default,
      errors: (await import(`../locales/${locale}/errors.json`)).default,
      projects: (await import(`../locales/${locale}/projects.json`)).default,
    },
  };
});
