import type { Prisma } from '../generated/prisma/client.js';

/**
 * The columns of a user that may leave the API. Every query that returns a user selects these,
 * so the password hash can't reach a response or a log by accident.
 */
export const publicUserSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  avatarUrl: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

export type User = Prisma.UserGetPayload<{ select: typeof publicUserSelect }>;

/** As the authentication package compares addresses: an accent typed as two code points matches the stored one. */
export const normalizeEmail = (email: string) => email.trim().normalize('NFC').toLowerCase();
