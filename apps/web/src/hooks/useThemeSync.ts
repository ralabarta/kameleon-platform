/**
 * useThemeSync Hook
 *
 * Synchronizes the user's theme preference from database with next-themes.
 * Loads theme preference on mount and keeps it in sync.
 */

'use client';

import { useEffect } from 'react';
import { useTheme } from 'next-themes';
import { trpc } from '@/lib/trpc';

export function useThemeSync() {
  const { theme, setTheme } = useTheme();
  const { data: preferences, isLoading } = trpc.userPreferences.getMyPreferences.useQuery(
    undefined,
    {
      // Only fetch once on mount
      staleTime: Infinity,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    }
  );

  // Load theme from preferences on mount
  useEffect(() => {
    if (preferences?.theme && preferences.theme !== theme) {
      setTheme(preferences.theme);
    }
  }, [preferences?.theme, setTheme, theme]);

  return {
    theme,
    isLoading,
    preferences,
  };
}
