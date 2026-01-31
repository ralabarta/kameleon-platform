/**
 * Language Switcher Component
 *
 * Allows users to switch between supported locales.
 * Uses NEXT_LOCALE cookie for persistence (no URL changes).
 */

'use client';

import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Check, ChevronDown } from 'lucide-react';

type Locale = 'en' | 'es';

// SVG flag components for cross-browser compatibility (Chrome Windows doesn't render emoji flags)
const FlagUS = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" className="h-4 w-5 rounded-sm">
    <path fill="#bd3d44" d="M0 0h640v480H0"/>
    <path stroke="#fff" strokeWidth="37" d="M0 55.3h640M0 129h640M0 203h640M0 277h640M0 351h640M0 425h640"/>
    <path fill="#192f5d" d="M0 0h364.8v258.5H0"/>
  </svg>
);

const FlagES = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" className="h-4 w-5 rounded-sm">
    <path fill="#c60b1e" d="M0 0h640v480H0z"/>
    <path fill="#ffc400" d="M0 120h640v240H0z"/>
  </svg>
);

const languages: Record<Locale, { name: string; Flag: React.FC }> = {
  en: { name: 'English', Flag: FlagUS },
  es: { name: 'Español', Flag: FlagES },
};

export function LanguageSwitcher() {
  const currentLocale = useLocale() as Locale;
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isOpen, setIsOpen] = useState(false);

  const handleLanguageChange = (newLocale: Locale) => {
    if (newLocale === currentLocale) {
      setIsOpen(false);
      return;
    }

    // Set cookie for next-intl middleware to detect
    document.cookie = `NEXT_LOCALE=${newLocale}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;

    // Refresh the page to apply new locale (same URL, different language)
    startTransition(() => {
      router.refresh();
    });

    setIsOpen(false);
  };

  const CurrentFlag = languages[currentLocale]?.Flag;

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-md hover:bg-accent transition-colors"
        disabled={isPending}
        aria-label="Change language"
      >
        {CurrentFlag && <CurrentFlag />}
        <span className="text-sm uppercase">{currentLocale}</span>
        <ChevronDown className={`h-3 w-3 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />

          {/* Dropdown */}
          <div className="absolute right-0 mt-2 w-40 bg-card border rounded-md shadow-lg z-20 py-1">
            {(Object.keys(languages) as Locale[]).map((lang) => {
              const { name, Flag } = languages[lang];
              return (
                <button
                  key={lang}
                  onClick={() => handleLanguageChange(lang)}
                  className={`w-full flex items-center gap-3 px-4 py-2 text-sm hover:bg-accent transition-colors ${
                    currentLocale === lang ? 'bg-accent/50' : ''
                  }`}
                  disabled={isPending}
                >
                  <Flag />
                  <span className="flex-1 text-left">{name}</span>
                  {currentLocale === lang && (
                    <Check className="h-4 w-4 text-primary" />
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
