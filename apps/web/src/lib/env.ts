import { z } from 'zod';

// Server-side only: the browser never talks to the API directly, it goes through the BFF routes in app/api.
const serverEnvSchema = z.object({
  API_URL: z.url().default('http://localhost:4000'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  /**
   * Secure cookies need HTTPS. Defaults to on in production; the local Docker stack serves plain
   * http://localhost and turns it off (Safari won't send Secure cookies over http, even to localhost).
   */
  SESSION_COOKIE_SECURE: z.stringbool().optional(),
});

export const serverEnv = serverEnvSchema.parse(process.env);
