import { z } from 'zod';
import { paginatedSchema, paginationQuerySchema } from '../common/pagination.js';
import { userSchema } from '../users/user.schemas.js';

const role = z.enum(['USER', 'ADMIN']);
const name = z.string().trim().min(1).max(80);
const email = z.email().max(254);
const password = z.string().min(8).max(128);

export const listUsersQuerySchema = paginationQuerySchema.extend({
  /** Matches name or email. */
  q: z.string().trim().max(100).optional(),
});
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;

export const createUserSchema = z.strictObject({ name, email, password, role: role.default('USER') });
export type CreateUserDto = z.infer<typeof createUserSchema>;

export const updateUserSchema = z.strictObject({ name, email, role }).partial();
export type UpdateUserDto = z.infer<typeof updateUserSchema>;

export const adminUserSchema = userSchema.extend({ booksCount: z.number().int() });
export const adminUserPageSchema = paginatedSchema(adminUserSchema);
