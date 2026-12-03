import { normalizeEmail } from '../users/user.js';

/** The address the request body names, normalised, or `''`. Keys the per-account sign-in limit. */
export function accountEmail(request: { body?: { email?: unknown } }): string {
  const email = request.body?.email;
  return typeof email === 'string' ? normalizeEmail(email) : '';
}
