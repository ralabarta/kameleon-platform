import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

// === Types ===
export type FeatureFlags = Record<string, boolean>;

export interface FeatureFlagsContextValue {
  flags: FeatureFlags;
  isEnabled: (flag: string) => boolean;
  setFlag: (flag: string, value: boolean) => void;
}

// === Context ===
const FeatureFlagsContext = createContext<FeatureFlagsContextValue | null>(null);

// === Provider ===
export interface FeatureFlagsProviderProps {
  children: ReactNode;
  initialFlags?: FeatureFlags;
}

export function FeatureFlagsProvider({ children, initialFlags = {} }: FeatureFlagsProviderProps) {
  const [flags, setFlags] = useState<FeatureFlags>(initialFlags);

  const isEnabled = useCallback(
    (flag: string): boolean => {
      return flags[flag] ?? false;
    },
    [flags]
  );

  const setFlag = useCallback((flag: string, value: boolean) => {
    setFlags((prev) => ({ ...prev, [flag]: value }));
  }, []);

  return (
    <FeatureFlagsContext.Provider value={{ flags, isEnabled, setFlag }}>
      {children}
    </FeatureFlagsContext.Provider>
  );
}

// === Hook ===
export function useFeatureFlags(): FeatureFlagsContextValue {
  const context = useContext(FeatureFlagsContext);
  if (!context) {
    throw new Error('useFeatureFlags must be used within a FeatureFlagsProvider');
  }
  return context;
}

export function useFeatureFlag(flag: string): boolean {
  const { isEnabled } = useFeatureFlags();
  return isEnabled(flag);
}

// === Utility Component ===
export interface FeatureProps {
  flag: string;
  children: ReactNode;
  fallback?: ReactNode;
}

export function Feature({ flag, children, fallback = null }: FeatureProps) {
  const isEnabled = useFeatureFlag(flag);
  return <>{isEnabled ? children : fallback}</>;
}
