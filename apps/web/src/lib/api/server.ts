import createClient from 'openapi-fetch';
import { cookies, headers } from 'next/headers';
import { cache } from 'react';
import { ACCESS_TOKEN_COOKIE } from '@/lib/auth/session-cookies';
import { serverEnv } from '@/lib/env';
import type { paths } from './schema';
import type { User } from './types';

// Below the browser's patience and any gateway limit: a slow API shows the error page, not a hang.
const API_TIMEOUT_MS = 8_000;

const fetchWithTimeout = (request: Request) =>
  fetch(request, { signal: AbortSignal.timeout(API_TIMEOUT_MS) });

/** Keeps the browser's IP visible to the API's per-IP rate limits instead of the web server's. */
export function forwardedFor(incoming: Headers): Record<string, string> {
  const forwarded = incoming.get('x-forwarded-for');
  return forwarded ? { 'x-forwarded-for': forwarded } : {};
}

/** For calls that need no session: sign-in, sign-up, token refresh. */
export const publicApi = createClient<paths>({ baseUrl: serverEnv.API_URL, fetch: fetchWithTimeout });

/** API client for server components, acting as the signed-in user (if any). */
export async function getServerApi() {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const accessToken = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
  return createClient<paths>({
    baseUrl: serverEnv.API_URL,
    fetch: fetchWithTimeout,
    headers: {
      ...forwardedFor(headerStore),
      ...(accessToken && { authorization: `Bearer ${accessToken}` }),
    },
  });
}

/** The signed-in user, or null for guests. Cached per request, so the header and the page share one call. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const cookieStore = await cookies();
  if (!cookieStore.has(ACCESS_TOKEN_COOKIE)) {
    return null;
  }
  const api = await getServerApi();
  const { data } = await api.GET('/auth/me');
  return data ?? null;
});
