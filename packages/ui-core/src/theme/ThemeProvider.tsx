import type { ReactNode, CSSProperties } from 'react';
import { createContext, useContext, useMemo } from 'react';

// === Types ===
export interface ThemeOverrides {
  colors?: Partial<{
    primary: string;
    primaryHover: string;
    primaryLight: string;
    primaryDark: string;
    background: string;
    backgroundSecondary: string;
    text: string;
    textSecondary: string;
    border: string;
    success: string;
    warning: string;
    error: string;
    info: string;
  }>;
  spacing?: Partial<{
    xs: string;
    sm: string;
    md: string;
    lg: string;
    xl: string;
  }>;
  radius?: Partial<{
    sm: string;
    md: string;
    lg: string;
    full: string;
  }>;
  fontSize?: Partial<{
    xs: string;
    sm: string;
    base: string;
    lg: string;
    xl: string;
  }>;
}

interface ThemeContextValue {
  overrides: ThemeOverrides;
}

// === Context ===
const ThemeContext = createContext<ThemeContextValue | null>(null);

// === CSS Variable Generation ===
function generateCSSVariables(overrides: ThemeOverrides): Record<string, string> {
  const variables: Record<string, string> = {};

  if (overrides.colors) {
    Object.entries(overrides.colors).forEach(([key, value]) => {
      if (value) {
        const cssKey = key.replace(/([A-Z])/g, '-$1').toLowerCase();
        variables[`--color-${cssKey}`] = value;
      }
    });
  }

  if (overrides.spacing) {
    Object.entries(overrides.spacing).forEach(([key, value]) => {
      if (value) {
        variables[`--spacing-${key}`] = value;
      }
    });
  }

  if (overrides.radius) {
    Object.entries(overrides.radius).forEach(([key, value]) => {
      if (value) {
        variables[`--radius-${key}`] = value;
      }
    });
  }

  if (overrides.fontSize) {
    Object.entries(overrides.fontSize).forEach(([key, value]) => {
      if (value) {
        variables[`--font-size-${key}`] = value;
      }
    });
  }

  return variables;
}

// === Provider ===
export interface ThemeProviderProps {
  children: ReactNode;
  overrides?: ThemeOverrides;
}

export function ThemeProvider({ children, overrides = {} }: ThemeProviderProps) {
  const cssVariables = useMemo(() => generateCSSVariables(overrides), [overrides]);

  // Cast CSS variables to CSSProperties with proper type handling
  const style = useMemo((): CSSProperties => {
    return cssVariables as unknown as CSSProperties;
  }, [cssVariables]);

  return (
    <ThemeContext.Provider value={{ overrides }}>
      <div style={style} className="theme-root">
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

// === Hook ===
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    // If no provider, return empty overrides
    return { overrides: {} };
  }
  return context;
}
