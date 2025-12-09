/**
 * Design tokens as CSS variables.
 * These can be overridden by the ThemeProvider.
 */
export const tokens = {
  colors: {
    // Primary
    primary: 'var(--color-primary, #2563eb)',
    primaryHover: 'var(--color-primary-hover, #1d4ed8)',
    primaryLight: 'var(--color-primary-light, #dbeafe)',
    primaryDark: 'var(--color-primary-dark, #1e40af)',

    // Neutral
    background: 'var(--color-background, #ffffff)',
    backgroundSecondary: 'var(--color-background-secondary, #f9fafb)',
    backgroundTertiary: 'var(--color-background-tertiary, #f3f4f6)',

    // Text
    text: 'var(--color-text, #111827)',
    textSecondary: 'var(--color-text-secondary, #4b5563)',
    textMuted: 'var(--color-text-muted, #9ca3af)',
    textInverse: 'var(--color-text-inverse, #ffffff)',

    // Border
    border: 'var(--color-border, #e5e7eb)',
    borderHover: 'var(--color-border-hover, #d1d5db)',

    // Semantic
    success: 'var(--color-success, #10b981)',
    successLight: 'var(--color-success-light, #d1fae5)',
    warning: 'var(--color-warning, #f59e0b)',
    warningLight: 'var(--color-warning-light, #fef3c7)',
    error: 'var(--color-error, #ef4444)',
    errorLight: 'var(--color-error-light, #fee2e2)',
    info: 'var(--color-info, #3b82f6)',
    infoLight: 'var(--color-info-light, #dbeafe)',
  },

  spacing: {
    xs: 'var(--spacing-xs, 0.25rem)',
    sm: 'var(--spacing-sm, 0.5rem)',
    md: 'var(--spacing-md, 1rem)',
    lg: 'var(--spacing-lg, 1.5rem)',
    xl: 'var(--spacing-xl, 2rem)',
    '2xl': 'var(--spacing-2xl, 3rem)',
  },

  radius: {
    none: 'var(--radius-none, 0)',
    sm: 'var(--radius-sm, 0.25rem)',
    md: 'var(--radius-md, 0.375rem)',
    lg: 'var(--radius-lg, 0.5rem)',
    xl: 'var(--radius-xl, 0.75rem)',
    full: 'var(--radius-full, 9999px)',
  },

  fontSize: {
    xs: 'var(--font-size-xs, 0.75rem)',
    sm: 'var(--font-size-sm, 0.875rem)',
    base: 'var(--font-size-base, 1rem)',
    lg: 'var(--font-size-lg, 1.125rem)',
    xl: 'var(--font-size-xl, 1.25rem)',
    '2xl': 'var(--font-size-2xl, 1.5rem)',
    '3xl': 'var(--font-size-3xl, 1.875rem)',
  },

  shadow: {
    sm: 'var(--shadow-sm, 0 1px 2px 0 rgb(0 0 0 / 0.05))',
    md: 'var(--shadow-md, 0 4px 6px -1px rgb(0 0 0 / 0.1))',
    lg: 'var(--shadow-lg, 0 10px 15px -3px rgb(0 0 0 / 0.1))',
  },

  transition: {
    fast: 'var(--transition-fast, 150ms ease)',
    normal: 'var(--transition-normal, 200ms ease)',
    slow: 'var(--transition-slow, 300ms ease)',
  },
} as const;

export type Tokens = typeof tokens;
export type ColorToken = keyof typeof tokens.colors;
export type SpacingToken = keyof typeof tokens.spacing;
export type RadiusToken = keyof typeof tokens.radius;
export type FontSizeToken = keyof typeof tokens.fontSize;
export type ShadowToken = keyof typeof tokens.shadow;
export type TransitionToken = keyof typeof tokens.transition;
