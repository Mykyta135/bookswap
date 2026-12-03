import { z } from 'zod';
import { paginatedSchema, paginationQuerySchema } from '../common/pagination.js';

const name = z.string().trim().min(1).max(200);
const author = z.string().trim().min(1).max(120);
// http(s) only: a `javascript:` URL rendered as an <img src> or link is an XSS vector.
const photoUrl = z.url({ protocol: /^https?$/ }).max(2048);

export const createBookSchema = z.strictObject({
  name,
  author,
  photoUrl: photoUrl.optional(),
});
export type CreateBookDto = z.infer<typeof createBookSchema>;

// Built from the field schemas, not createBookSchema.partial(): every field optional, none defaulted.
// `photoUrl: null` removes the photo.
export const updateBookSchema = z.strictObject({ name, author, photoUrl: photoUrl.nullable() }).partial();
export type UpdateBookDto = z.infer<typeof updateBookSchema>;

export const listBooksQuerySchema = paginationQuerySchema.extend({
  /** Matches name or author, case-insensitive, anywhere in the text. */
  q: z.string().trim().max(100).optional(),
  sort: z.enum(['name', 'author']).default('name'),
  order: z.enum(['asc', 'desc']).default('asc'),
});
export type ListBooksQuery = z.infer<typeof listBooksQuerySchema>;

export const ownerSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  avatarUrl: z.string().nullable(),
});

export const bookSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  author: z.string(),
  photoUrl: z.string().nullable(),
  createdAt: z.iso.datetime(),
  owner: ownerSchema,
});

export const bookPageSchema = paginatedSchema(bookSchema);
