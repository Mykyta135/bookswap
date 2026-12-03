import { serverEnv } from '@/lib/env';

export const ACCESS_TOKEN_COOKIE = 'bookswap_access';
export const REFRESH_TOKEN_COOKIE = 'bookswap_refresh';

// Matches the API's refresh token lifetime (30 days); the API still enforces the real expiry.
const REFRESH_TOKEN_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
  /** Access token lifetime, in seconds. */
  expiresIn: number;
}

interface CookieOptions {
  httpOnly: boolean;
  secure: boolean;
  sameSite: 'lax';
  path: string;
  maxAge: number;
}

/** What both `cookies()` in a route handler and `NextResponse#cookies` can do. */
interface CookieWriter {
  set(name: string, value: string, options: CookieOptions): unknown;
  delete(name: string): unknown;
}

// JavaScript never sees the tokens (httpOnly), so an XSS can't steal them; SameSite=Lax blocks
// cross-site POSTs carrying them.
const cookieOptions = (maxAge: number): CookieOptions => ({
  httpOnly: true,
  secure: serverEnv.SESSION_COOKIE_SECURE ?? serverEnv.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
  maxAge,
});

export function setSessionCookies(jar: CookieWriter, tokens: SessionTokens): void {
  // The access cookie dies with the token, so "no access cookie" means "refresh before calling the API".
  jar.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, cookieOptions(tokens.expiresIn));
  jar.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken, cookieOptions(REFRESH_TOKEN_MAX_AGE_SECONDS));
}

export function clearSessionCookies(jar: CookieWriter): void {
  jar.delete(ACCESS_TOKEN_COOKIE);
  jar.delete(REFRESH_TOKEN_COOKIE);
}
