import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import { toApiError } from '@/lib/api/errors';

// Same limits as the API (apps/api/src/uploads/uploads.controller.ts); checked here first to save
// a slow upload that would be refused anyway.
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const uploadedImageSchema = z.object({ url: z.url() });

async function uploadImage(file: File): Promise<string> {
  if (!IMAGE_TYPES.includes(file.type)) {
    throw new Error('Choose a JPEG, PNG or WebP image.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('That image is over 5 MB. Choose a smaller one.');
  }
  const body = new FormData();
  body.append('file', file);
  // Multipart isn't something the generated JSON client sends, so this one call uses fetch directly.
  const response = await fetch('/api/uploads/images', { method: 'POST', body });
  const json: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw toApiError(response.status, json);
  }
  return uploadedImageSchema.parse(json).url;
}

export function useUploadImage() {
  return useMutation({
    mutationFn: uploadImage,
    meta: { hasInlineErrors: true },
  });
}
