import { z } from 'zod';

/** A user as the API returns it (see `publicUserSelect`). */
export const userSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  name: z.string(),
  role: z.enum(['USER', 'ADMIN']),
  avatarUrl: z.string().nullable(),
  createdAt: z.iso.datetime(),
});
