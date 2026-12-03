import { z } from 'zod';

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

// Same rules as the API (apps/api/src/auth/auth.schemas.ts).
export const forgotPasswordSchema = z.object({ email });
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({ password: registerSchema.shape.password });
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

/** Only same-site paths, so `?next=` can't send people to another site after they sign in. */
export function safeRedirectPath(next: string | null): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/books';
}
