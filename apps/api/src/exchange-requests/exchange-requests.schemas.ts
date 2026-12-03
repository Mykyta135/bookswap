import { z } from 'zod';
import { paginatedSchema } from '../common/pagination.js';

export const exchangeRequestSchema = z.object({
  id: z.uuid(),
  bookId: z.uuid(),
  createdAt: z.iso.datetime(),
});

export const incomingRequestSchema = z.object({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  readAt: z.iso.datetime().nullable(),
  book: z.object({ id: z.uuid(), name: z.string(), author: z.string() }),
  requester: z.object({ id: z.uuid(), name: z.string(), email: z.email() }),
});

export const incomingRequestPageSchema = paginatedSchema(incomingRequestSchema).extend({
  /** Across all pages: drives the badge in the web header. */
  unreadCount: z.number().int(),
});
