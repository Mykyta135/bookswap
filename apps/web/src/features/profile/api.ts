import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { api, unwrap } from '@/lib/api/client';
import type { ProfileValues } from './schemas';

export function useUpdateProfile() {
  const router = useRouter();
  return useMutation({
    mutationFn: ({ avatarUrl, ...values }: ProfileValues) =>
      unwrap(api.PATCH('/me', { body: { ...values, avatarUrl: avatarUrl.trim() || null } })),
    // The header shows the name and avatar from the server render.
    onSuccess: () => router.refresh(),
    meta: { hasInlineErrors: true },
  });
}
