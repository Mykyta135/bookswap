import { z } from 'zod';

/** Validated at startup by ConfigModule: a missing or malformed variable stops the app before it serves a request. */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(4000),
  /** Public URL of the web app: links in emails point here. */
  WEB_URL: z.url().default('http://localhost:3000'),

  DATABASE_URL: z.url(),
  REDIS_URL: z.url(),

  /** Signs the access tokens (HS256). Generate with: openssl rand -base64 32 */
  JWT_SECRET: z.string().min(32),

  SMTP_URL: z.url(),
  /** `never` only for a local catcher such as Mailpit; real relays require STARTTLS. */
  SMTP_STARTTLS: z.enum(['required', 'opportunistic', 'never']).default('required'),
  MAIL_FROM: z.string().default('BookSwap <no-reply@bookswap.local>'),

  S3_ENDPOINT: z.url().optional(),
  S3_REGION: z.string().default('us-east-1'),
  S3_BUCKET: z.string().default('images'),
  /** Where the bucket's objects are publicly readable, e.g. http://localhost:8333/images */
  S3_PUBLIC_URL: z.url(),
  /** Optional: a local SeaweedFS accepts any key; R2/S3 need real ones from the secret store. */
  AWS_ACCESS_KEY_ID: z.string().min(1).optional(),
  AWS_SECRET_ACCESS_KEY: z.string().min(1).optional(),
});

export type Env = z.infer<typeof envSchema>;
