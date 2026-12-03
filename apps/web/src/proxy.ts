import { NextResponse, type NextRequest } from 'next/server';
import { refreshSession, type RefreshResult } from '@/lib/auth/refresh-session';
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  clearSessionCookies,
  setSessionCookies,
} from '@/lib/auth/session-cookies';

const PRIVATE_PREFIXES = ['/me', '/profile', '/admin'];
const GUEST_ONLY_PREFIXES = ['/login', '/register'];

const startsWithAny = (pathname: string, prefixes: string[]) =>
  prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

/**
 * Renews an expired access token before anything renders, and keeps guests out of private pages.
 * This is an optimistic check on cookies only: the API verifies the token and the role on every call.
 */
export async function proxy(request: NextRequest) {
  const refresh = await renewSession(request);
  const isSignedIn = request.cookies.has(ACCESS_TOKEN_COOKIE) || refresh?.status === 'refreshed';
  const { pathname, search } = request.nextUrl;

  let response: NextResponse;
  if (!isSignedIn && startsWithAny(pathname, PRIVATE_PREFIXES)) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', `${pathname}${search}`);
    response = NextResponse.redirect(loginUrl);
  } else if (isSignedIn && startsWithAny(pathname, GUEST_ONLY_PREFIXES)) {
    response = NextResponse.redirect(new URL('/books', request.url));
  } else {
    // Rewrite the incoming cookies too, so server components and route handlers in this same request
    // already see the new token.
    if (refresh?.status === 'refreshed') {
      request.cookies.set(ACCESS_TOKEN_COOKIE, refresh.tokens.accessToken);
      request.cookies.set(REFRESH_TOKEN_COOKIE, refresh.tokens.refreshToken);
    } else if (refresh?.status === 'rejected') {
      request.cookies.delete([ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE]);
    }
    response = NextResponse.next({ request: { headers: request.headers } });
  }

  if (refresh?.status === 'refreshed') {
    setSessionCookies(response.cookies, refresh.tokens);
  } else if (refresh?.status === 'rejected') {
    clearSessionCookies(response.cookies);
  }
  return response;
}

async function renewSession(request: NextRequest): Promise<RefreshResult | null> {
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  if (request.cookies.has(ACCESS_TOKEN_COOKIE) || !refreshToken) {
    return null;
  }
  try {
    return await refreshSession(refreshToken, request.headers);
  } catch {
    // API unreachable: keep the cookies and let the page show its error state.
    return null;
  }
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|webp|ico)$).*)'],
};
