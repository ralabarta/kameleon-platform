/**
 * Accessibility (A11y) Utilities
 *
 * ARIA labels, screen reader utilities, and accessibility helpers.
 */

import React from 'react';

/**
 * Visually hidden content for screen readers
 */
export function VisuallyHidden({
  children,
  as: Component = 'span',
}: {
  children: React.ReactNode;
  as?: React.ElementType;
}) {
  return (
    <Component
      style={{
        position: 'absolute',
        width: '1px',
        height: '1px',
        padding: 0,
        margin: '-1px',
        overflow: 'hidden',
        clip: 'rect(0, 0, 0, 0)',
        whiteSpace: 'nowrap',
        border: 0,
      }}
    >
      {children}
    </Component>
  );
}

/**
 * Live region for announcing dynamic updates
 */
export function LiveRegion({
  children,
  mode = 'polite',
  atomic = true,
}: {
  children: React.ReactNode;
  mode?: 'polite' | 'assertive' | 'off';
  atomic?: boolean;
}) {
  return (
    <div
      role="status"
      aria-live={mode}
      aria-atomic={atomic}
      className="sr-only"
    >
      {children}
    </div>
  );
}

/**
 * Skip link for keyboard navigation
 */
export function SkipLink({
  href = '#main-content',
  children = 'Skip to main content',
}: {
  href?: string;
  children?: React.ReactNode;
}) {
  return (
    <a
      href={href}
      className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md"
    >
      {children}
    </a>
  );
}

/**
 * Common ARIA labels for consistent labeling
 */
export const ARIA_LABELS = {
  // Navigation
  MAIN_NAV: 'Main navigation',
  BREADCRUMB: 'Breadcrumb',
  PAGINATION: 'Pagination',
  SIDEBAR: 'Sidebar navigation',

  // Actions
  CLOSE: 'Close',
  OPEN_MENU: 'Open menu',
  EXPAND: 'Expand',
  COLLAPSE: 'Collapse',
  SEARCH: 'Search',
  FILTER: 'Filter',
  SORT: 'Sort',
  REFRESH: 'Refresh',
  SUBMIT: 'Submit',
  CANCEL: 'Cancel',
  DELETE: 'Delete',
  EDIT: 'Edit',
  SAVE: 'Save',
  COPY: 'Copy',
  DOWNLOAD: 'Download',

  // Status
  LOADING: 'Loading',
  ERROR: 'Error',
  SUCCESS: 'Success',
  WARNING: 'Warning',
  INFO: 'Information',

  // Form
  REQUIRED: 'Required',
  OPTIONAL: 'Optional',
  SHOW_PASSWORD: 'Show password',
  HIDE_PASSWORD: 'Hide password',

  // Table
  SELECT_ROW: 'Select row',
  SELECT_ALL: 'Select all rows',
  SORT_ASC: 'Sort ascending',
  SORT_DESC: 'Sort descending',

  // Dialog
  DIALOG: 'Dialog',
  ALERT_DIALOG: 'Alert dialog',
  MODAL: 'Modal',
} as const;

/**
 * Generate ARIA description for action buttons
 */
export function getActionAriaLabel(
  action: string,
  itemName: string,
  itemType?: string
): string {
  const type = itemType ? `${itemType} ` : '';
  return `${action} ${type}${itemName}`;
}

/**
 * Focus trap hook for modals and dialogs
 */
export function useFocusTrap(isActive: boolean) {
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!isActive || !containerRef.current) return;

    const container = containerRef.current;
    const focusableElements = container.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );

    if (focusableElements.length === 0) return;

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    // Focus first element
    firstElement.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement.focus();
        }
      } else {
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    };

    container.addEventListener('keydown', handleKeyDown);
    return () => container.removeEventListener('keydown', handleKeyDown);
  }, [isActive]);

  return containerRef;
}

/**
 * Hook for announcing updates to screen readers
 */
export function useAnnounce() {
  const announce = React.useCallback(
    (message: string, mode: 'polite' | 'assertive' = 'polite') => {
      const el = document.createElement('div');
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', mode);
      el.setAttribute('aria-atomic', 'true');
      el.className = 'sr-only';
      el.textContent = message;
      document.body.appendChild(el);

      // Remove after announcement
      setTimeout(() => {
        document.body.removeChild(el);
      }, 1000);
    },
    []
  );

  return announce;
}

/**
 * Hook for keyboard shortcut handling
 */
export function useKeyboardShortcut(
  key: string,
  callback: () => void,
  options?: {
    ctrl?: boolean;
    alt?: boolean;
    shift?: boolean;
    enabled?: boolean;
  }
) {
  const { ctrl, alt, shift, enabled = true } = options || {};

  React.useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === key.toLowerCase() &&
        (!ctrl || e.ctrlKey || e.metaKey) &&
        (!alt || e.altKey) &&
        (!shift || e.shiftKey)
      ) {
        e.preventDefault();
        callback();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [key, ctrl, alt, shift, callback, enabled]);
}

/**
 * Accessible icon wrapper
 */
export function AccessibleIcon({
  children,
  label,
}: {
  children: React.ReactNode;
  label: string;
}) {
  return (
    <span role="img" aria-label={label}>
      {children}
    </span>
  );
}

/**
 * CSS for sr-only class
 */
export const srOnlyCSS = `
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.sr-only:focus {
  position: static;
  width: auto;
  height: auto;
  padding: inherit;
  margin: 0;
  overflow: visible;
  clip: auto;
  white-space: normal;
}
`;

export default {
  VisuallyHidden,
  LiveRegion,
  SkipLink,
  AccessibleIcon,
  ARIA_LABELS,
};
