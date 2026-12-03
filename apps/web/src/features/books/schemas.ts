import { z } from 'zod';

export const bookSchema = z.object({
  name: z.string().trim().min(1, 'Enter the title').max(200),
  author: z.string().trim().min(1, 'Enter the author').max(120),
  photoUrl: z.union([
    z.literal(''),
    z.url({ protocol: /^https?$/, error: 'Use a link that starts with http:// or https://' }).max(2048),
  ]),
});

export type BookValues = z.infer<typeof bookSchema>;
