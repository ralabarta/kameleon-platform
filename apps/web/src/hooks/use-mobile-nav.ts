'use client';

import { useState, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Custom hook for managing mobile navigation state
 *
 * Features:
 * - Toggle menu open/closed state
 * - Auto-close on route change
 * - Body scroll lock when menu is open
 * - Close on escape key press
 */
export function useMobileNav() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  // Toggle menu
  const toggle = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  // Open menu
  const open = useCallback(() => {
    setIsOpen(true);
  }, []);

  // Close menu
  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  // Close on route change
  useEffect(() => {
    close();
  }, [pathname, close]);

  // Body scroll lock and escape key handler
  useEffect(() => {
    if (isOpen) {
      // Add class to body to prevent scroll
      document.body.classList.add('menu-open');

      // Handle escape key
      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          close();
        }
      };

      document.addEventListener('keydown', handleEscape);

      return () => {
        document.body.classList.remove('menu-open');
        document.removeEventListener('keydown', handleEscape);
      };
    } else {
      document.body.classList.remove('menu-open');
      return undefined; // Explicit return for consistency
    }
  }, [isOpen, close]);

  return {
    isOpen,
    toggle,
    open,
    close,
  };
}
