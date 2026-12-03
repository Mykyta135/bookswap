import { z } from 'zod';

export const uploadedImageSchema = z.object({
  /** Public URL of the stored image, ready to save as a book's `photoUrl` or a user's `avatarUrl`. */
  url: z.url(),
});
export type UploadedImage = z.infer<typeof uploadedImageSchema>;
