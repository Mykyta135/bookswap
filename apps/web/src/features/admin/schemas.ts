import { z } from 'zod';

// Same rules as the API (apps/api/src/admin/admin-users.schemas.ts).
export const ROLES = ['USER', 'ADMIN'] as const;

const userFields = {
  name: z.string().trim().min(1, 'Enter a name').max(80),
  email: z.email('Enter a valid email').max(254),
  role: z.enum(ROLES),
};

export const createUserSchema = z.object({
  ...userFields,
  password: z.string().min(8, 'Use at least 8 characters').max(128),
});
export type CreateUserValues = z.infer<typeof createUserSchema>;

export const updateUserSchema = z.object(userFields);
export type UpdateUserValues = z.infer<typeof updateUserSchema>;
