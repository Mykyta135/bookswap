import { loginSchema } from '@/features/auth/schemas';
import { forwardedFor, publicApi } from '@/lib/api/server';
import { invalidBody, respondWithSession } from '@/lib/auth/session-response';

export async function POST(request: Request) {
  const body = loginSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return invalidBody();
  }
  return respondWithSession(
    await publicApi.POST('/auth/login', { body: body.data, headers: forwardedFor(request.headers) }),
  );
}
