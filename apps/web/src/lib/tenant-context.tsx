/**
 * Tenant Context
 *
 * Provides tenant information throughout the app.
 */

'use client';

import { createContext, useContext, ReactNode } from 'react';

interface TenantContextValue {
  tenantSlug: string | null;
  tenantId?: string;
}

const TenantContext = createContext<TenantContextValue>({
  tenantSlug: null,
});

export function useTenant() {
  const context = useContext(TenantContext);
  if (!context) {
    throw new Error('useTenant must be used within TenantProvider');
  }
  return context;
}

export function TenantProvider({
  children,
  tenantSlug,
}: {
  children: ReactNode;
  tenantSlug: string | null;
}) {
  return (
    <TenantContext.Provider value={{ tenantSlug }}>
      {children}
    </TenantContext.Provider>
  );
}
