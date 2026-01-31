/**
 * Next.js Middleware
 *
 * Handles:
 * 1. Locale detection and routing (next-intl)
 * 2. Authentication and protected routes
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { locales, defaultLocale } from './i18n';

const publicRoutes = ['/', '/login', '/signup', '/accept-invitation', '/forgot-password', '/reset-password', '/auth/callback'];
const authRoutes = ['/login', '/signup', '/forgot-password', '/reset-password'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Step 1: Handle internationalization
  // Extract locale from pathname if present
  const pathnameHasLocale = locales.some(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );

  let pathnameWithoutLocale = pathname;
  if (pathnameHasLocale) {
    const locale = pathname.split('/')[1];
    pathnameWithoutLocale = pathname.slice(locale.length + 1) || '/';
  }

  // Step 2: Authentication checks (using pathname without locale)
  const isPublicRoute = publicRoutes.some(
    (route) =>
      pathnameWithoutLocale === route ||
      pathnameWithoutLocale.startsWith(`${route}/`)
  );

  const isAuthRoute = authRoutes.some(
    (route) =>
      pathnameWithoutLocale === route ||
      pathnameWithoutLocale.startsWith(`${route}/`)
  );

  // Get session token from cookie or Authorization header
  const sessionToken =
    request.cookies.get('kameleon-session')?.value ||
    request.headers.get('authorization')?.replace('Bearer ', '');

  // Redirect to login if accessing protected route without session
  if (!isPublicRoute && !sessionToken) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathnameWithoutLocale);
    return NextResponse.redirect(loginUrl);
  }

  // Redirect to home if accessing auth page with active session
  // The home page will then redirect to the correct dashboard based on user role
  if (isAuthRoute && sessionToken) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // Step 3: Set locale header for next-intl (without using intlMiddleware which causes issues)
  // Read locale from cookie or use default
  const localeCookie = request.cookies.get('NEXT_LOCALE')?.value;
  const locale = localeCookie && locales.includes(localeCookie as 'en' | 'es') 
    ? localeCookie 
    : defaultLocale;

  // Continue with the request, adding locale header
  const response = NextResponse.next();
  response.headers.set('x-next-intl-locale', locale);
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
