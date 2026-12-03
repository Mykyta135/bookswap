import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/api/server';

/**
 * Sends a signed-in user away from /login and /register. It asks the API rather than trusting the
 * cookie: an access cookie the API rejects (deleted user, rotated secret) must still reach the form.
 */
export async function RedirectSignedIn() {
  const user = await getCurrentUser();
  if (user) {
    redirect('/books');
  }
  return null;
}
