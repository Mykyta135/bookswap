import { z } from 'zod';

// Server-side only: the browser never talks to the API directly, it goes through the BFF routes in app/api.
const serverEnvSchema = z.object({
  API_URL: z.url().default('http://localhost:4000'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
});

export const serverEnv = serverEnvSchema.parse(process.env);
