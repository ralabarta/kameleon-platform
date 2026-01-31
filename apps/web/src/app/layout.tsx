/**
 * Root Layout
 *
 * Base layout with providers and global styles.
 * Includes:
 * - next-themes for theme management
 * - next-intl for internationalization
 * - tRPC for API calls
 * - Auth context
 * - Maintenance context
 */

import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import './globals.css';
import { TRPCProvider } from '@/lib/trpc-provider';
import { AuthProvider } from '@/lib/auth/AuthProvider';
import { ThemeProvider } from '@/providers/theme-provider';
import { MaintenanceProvider } from '@/lib/maintenance';
import { Toaster } from 'sonner';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Kameleon Platform',
  description: 'Multi-tenant SaaS platform',
  viewport: {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 5,
    userScalable: true,
    viewportFit: 'cover',
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className={inter.className}>
        <NextIntlClientProvider messages={messages}>
          <ThemeProvider>
            <TRPCProvider>
              <AuthProvider>
                <MaintenanceProvider>
                  {children}
                  <Toaster position="top-right" />
                </MaintenanceProvider>
              </AuthProvider>
            </TRPCProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
