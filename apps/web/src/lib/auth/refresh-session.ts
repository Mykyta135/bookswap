import { forwardedFor, publicApi } from '@/lib/api/server';
import type { SessionTokens } from './session-cookies';

export type RefreshResult = { status: 'refreshed'; tokens: SessionTokens } | { status: 'rejected' };

// The API rotates refresh tokens and treats a second use of one as theft (it revokes the whole session).
// A page load fires several requests at once, all carrying the same expired session, so they share one
// refresh call, and the result stays here briefly for requests already in flight with the old cookie.
// Bounded: only accepted tokens stay, for a few seconds. One process only; several instances would share
// this through Redis.
const REUSE_WINDOW_MS = 10_000;
const inFlight = new Map<string, Promise<RefreshResult>>();

export function refreshSession(refreshToken: string, incoming: Headers): Promise<RefreshResult> {
  const existing = inFlight.get(refreshToken);
  if (existing) {
    return existing;
  }
  const pending = requestRefresh(refreshToken, incoming);
  inFlight.set(refreshToken, pending);
  pending.then(
    (result) => {
      if (result.status === 'refreshed') {
        setTimeout(() => inFlight.delete(refreshToken), REUSE_WINDOW_MS);
      } else {
        inFlight.delete(refreshToken);
      }
    },
    () => inFlight.delete(refreshToken),
  );
  return pending;
}

async function requestRefresh(refreshToken: string, incoming: Headers): Promise<RefreshResult> {
  const { data, response } = await publicApi.POST('/auth/refresh', {
    body: { refreshToken },
    headers: forwardedFor(incoming),
  });
  if (data) {
    return { status: 'refreshed', tokens: data };
  }
  if (response.status === 401) {
    return { status: 'rejected' };
  }
  // 429 or 5xx: the session may still be fine, so keep the cookies and let the next request retry.
  throw new Error(`Token refresh failed with ${response.status}`);
}
