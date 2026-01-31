'use client';

/**
 * Remember Me Functionality
 *
 * Persistent login with secure cookie handling.
 */

import React, { useState, useEffect } from 'react';

/**
 * Cookie configuration
 */
const REMEMBER_ME_COOKIE = 'kameleon_remember';
const REMEMBER_ME_DURATION = 30 * 24 * 60 * 60 * 1000; // 30 days

/**
 * Set remember me preference
 */
export function setRememberMe(enabled: boolean): void {
  if (enabled) {
    const expires = new Date(Date.now() + REMEMBER_ME_DURATION);
    document.cookie = `${REMEMBER_ME_COOKIE}=true; expires=${expires.toUTCString()}; path=/; SameSite=Lax; Secure`;
  } else {
    document.cookie = `${REMEMBER_ME_COOKIE}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
  }
}

/**
 * Check if remember me is enabled
 */
export function getRememberMe(): boolean {
  if (typeof document === 'undefined') return false;
  return document.cookie.includes(`${REMEMBER_ME_COOKIE}=true`);
}

/**
 * Remember Me Checkbox Component
 */
export function RememberMeCheckbox({
  defaultChecked = false,
  onChange,
}: {
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
}) {
  const [checked, setChecked] = useState(defaultChecked);

  useEffect(() => {
    // Check stored preference on mount
    const stored = getRememberMe();
    if (stored !== checked) {
      setChecked(stored);
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const isChecked = e.target.checked;
    setChecked(isChecked);
    setRememberMe(isChecked);
    onChange?.(isChecked);
  };

  return (
    <label className="flex items-center gap-2 cursor-pointer select-none">
      <input
        type="checkbox"
        checked={checked}
        onChange={handleChange}
        className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
        aria-label="Remember me for 30 days"
      />
      <span className="text-sm text-muted-foreground">
        Remember me for 30 days
      </span>
    </label>
  );
}

/**
 * Hook for remember me state
 */
export function useRememberMe() {
  const [isRemembered, setIsRemembered] = useState(false);

  useEffect(() => {
    setIsRemembered(getRememberMe());
  }, []);

  const setRemembered = (value: boolean) => {
    setRememberMe(value);
    setIsRemembered(value);
  };

  return {
    isRemembered,
    setRemembered,
  };
}

/**
 * Session duration based on remember me
 */
export function getSessionDuration(rememberMe: boolean): number {
  if (rememberMe) {
    return REMEMBER_ME_DURATION;
  }
  // Default session: 24 hours
  return 24 * 60 * 60 * 1000;
}

export default RememberMeCheckbox;
