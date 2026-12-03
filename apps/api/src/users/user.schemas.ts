import { z } from 'zod';

export const userSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  name: z.string(),
  role: z.enum(['USER', 'ADMIN']),
  avatarUrl: z.string().nullable(),
  createdAt: z.iso.datetime(),
});

export const updateProfileSchema = z
  .strictObject({
    name: z.string().trim().min(1).max(80),
    email: z.email().max(254),
    avatarUrl: z
      .url({ protocol: /^https?$/ })
      .max(2048)
      .nullable(),
  })
  .partial();
export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;
