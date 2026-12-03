import { z } from 'zod';
import { userSchema } from '../users/user.schemas.js';

const email = z.email().max(254);

export const registerSchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  email,
  password: z.string().min(8).max(128),
});
export type RegisterDto = z.infer<typeof registerSchema>;

// No minimum here: a password set under an older rule must still sign in.
export const loginSchema = z.strictObject({
  email,
  password: z.string().max(128),
});
export type LoginDto = z.infer<typeof loginSchema>;

export const refreshTokenSchema = z.strictObject({
  refreshToken: z.string().min(1).max(512),
});
export type RefreshTokenDto = z.infer<typeof refreshTokenSchema>;

export const tokenPairSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  /** Access token lifetime, in seconds. */
  expiresIn: z.number().int(),
});

export const authResponseSchema = tokenPairSchema.extend({ user: userSchema });
