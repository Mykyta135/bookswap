import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import type { User } from '@/lib/api/types';
import { setSessionCookies, type SessionTokens } from './session-cookies';

interface SignInResult {
  data?: SessionTokens & { user: User };
  error?: unknown;
  response: Response;
}

/** Puts the tokens into httpOnly cookies and gives the browser only the user. */
export async function respondWithSession({ data, error, response }: SignInResult): Promise<NextResponse> {
  if (!data) {
    return NextResponse.json(error, { status: response.status });
  }
  const { user, ...tokens } = data;
  setSessionCookies(await cookies(), tokens);
  return NextResponse.json({ user });
}

export const invalidBody = () =>
  NextResponse.json(
    { statusCode: 400, error: 'Bad Request', message: 'Check the form and try again' },
    { status: 400 },
  );
