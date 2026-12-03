import type { NextRequest } from 'next/server';
import { forwardedFor } from '@/lib/api/server';
import { ACCESS_TOKEN_COOKIE } from '@/lib/auth/session-cookies';
import { serverEnv } from '@/lib/env';

const API_TIMEOUT_MS = 10_000;
const REQUEST_HEADERS = ['accept', 'content-type'];
const RESPONSE_HEADERS = ['content-type', 'retry-after', 'x-request-id'];

/**
 * The BFF: browser calls to /api/<path> go to the API's /<path> with the session token from the
 * httpOnly cookie as a Bearer header. The token never reaches JavaScript.
 */
async function forward(request: NextRequest, { params }: RouteContext<'/api/[...path]'>): Promise<Response> {
  const { path } = await params;
  const target = new URL(
    `/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`,
    serverEnv.API_URL,
  );

  const headers = new Headers(forwardedFor(request.headers));
  for (const name of REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) {
      headers.set(name, value);
    }
  }
  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  if (accessToken) {
    headers.set('authorization', `Bearer ${accessToken}`);
  }

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    const responseHeaders = new Headers();
    for (const name of RESPONSE_HEADERS) {
      const value = upstream.headers.get(name);
      if (value) {
        responseHeaders.set(name, value);
      }
    }
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return Response.json(
      {
        statusCode: 502,
        error: 'Bad Gateway',
        message: 'The server is not responding. Try again in a moment.',
      },
      { status: 502 },
    );
  }
}

export { forward as DELETE, forward as GET, forward as PATCH, forward as POST, forward as PUT };
