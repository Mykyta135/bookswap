import { cookies } from 'next/headers';
import { forwardedFor, publicApi } from '@/lib/api/server';
import { REFRESH_TOKEN_COOKIE, clearSessionCookies } from '@/lib/auth/session-cookies';

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE)?.value;
  if (refreshToken) {
    // Revoke on the server too, so a copied refresh token stops working. Sign-out succeeds locally
    // even if the API is down: the cookies go either way.
    await publicApi
      .POST('/auth/logout', { body: { refreshToken }, headers: forwardedFor(request.headers) })
      .catch(() => undefined);
  }
  clearSessionCookies(cookieStore);
  return new Response(null, { status: 204 });
}
