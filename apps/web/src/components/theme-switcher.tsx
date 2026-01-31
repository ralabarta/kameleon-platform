/**
 * Theme Switcher Component
 *
 * Allows users to switch between light, dark, and system themes.
 * Persists theme preference to UserPreferences via tRPC.
 */

'use client';

import { useTheme } from 'next-themes';
import { useState, useEffect } from 'react';
import { trpc } from '@/lib/trpc';

type Theme = 'light' | 'dark' | 'system';

const themes: { value: Theme; label: string; icon: string }[] = [
  { value: 'light', label: 'Light', icon: '☀️' },
  { value: 'dark', label: 'Dark', icon: '🌙' },
  { value: 'system', label: 'System', icon: '💻' },
];

export function ThemeSwitcher() {
  const { theme, setTheme, systemTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const updatePreferences = trpc.userPreferences.updateMyPreferences.useMutation();

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  const handleThemeChange = (newTheme: Theme) => {
    setTheme(newTheme);

    // Update user preferences in database
    updatePreferences.mutate({ theme: newTheme });

    setIsOpen(false);
  };

  if (!mounted) {
    return (
      <div className="w-10 h-10 rounded-md bg-gray-100 dark:bg-gray-800 animate-pulse" />
    );
  }

  const currentTheme = theme as Theme;
  const effectiveTheme = currentTheme === 'system' ? systemTheme : currentTheme;
  const currentThemeData = themes.find((t) => t.value === currentTheme) || themes[2];

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        aria-label="Toggle theme"
      >
        <span className="text-xl">{currentThemeData.icon}</span>
        <span className="text-sm font-medium">{currentThemeData.label}</span>
        <svg
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />

          {/* Dropdown */}
          <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-900 rounded-md shadow-lg border border-gray-200 dark:border-gray-700 z-20">
            <div className="py-1">
              {themes.map((themeOption) => (
                <button
                  key={themeOption.value}
                  onClick={() => handleThemeChange(themeOption.value)}
                  className={`w-full flex items-center gap-3 px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors ${
                    currentTheme === themeOption.value
                      ? 'bg-gray-50 dark:bg-gray-800 font-medium'
                      : ''
                  }`}
                >
                  <span className="text-xl">{themeOption.icon}</span>
                  <span>{themeOption.label}</span>
                  {currentTheme === themeOption.value && (
                    <svg
                      className="w-4 h-4 ml-auto text-blue-600"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                </button>
              ))}
            </div>

            {/* Preview of system theme */}
            {currentTheme === 'system' && (
              <div className="px-4 py-2 border-t border-gray-200 dark:border-gray-700 text-xs text-gray-500 dark:text-gray-400">
                System: {effectiveTheme === 'dark' ? 'Dark' : 'Light'}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
