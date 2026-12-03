import { z } from 'zod';

// Same rules as the API (apps/api/src/users/user.schemas.ts, updateProfileSchema).
export const profileSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(80),
  email: z.email('Enter a valid email').max(254),
  avatarUrl: z.union([
    z.literal(''),
    z.url({ protocol: /^https?$/, error: 'Use a link that starts with http:// or https://' }).max(2048),
  ]),
});

export type ProfileValues = z.infer<typeof profileSchema>;
