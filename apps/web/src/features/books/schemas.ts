import { z } from 'zod';

// Same limits as the API (apps/api/src/books/books.schemas.ts).
export const bookSchema = z.object({
  name: z.string().trim().min(1, 'Enter the title').max(200),
  author: z.string().trim().min(1, 'Enter the author').max(120),
  photoUrl: z.union([
    z.literal(''),
    z.url({ protocol: /^https?$/, error: 'Use a link that starts with http:// or https://' }).max(2048),
  ]),
});

export type BookValues = z.infer<typeof bookSchema>;
