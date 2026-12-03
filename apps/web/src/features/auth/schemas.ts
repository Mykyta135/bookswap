import { z } from 'zod';

// Same rules as the API (apps/api/src/auth/auth.schemas.ts), so the form catches mistakes before a round trip.
const email = z.email('Enter a valid email').max(254);

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password').max(128),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(80),
  email,
  password: z.string().min(8, 'Use at least 8 characters').max(128),
});
export type RegisterValues = z.infer<typeof registerSchema>;

/** Only same-site paths, so `?next=` can't send people to another site after they sign in. */
export function safeRedirectPath(next: string | null): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/books';
}
