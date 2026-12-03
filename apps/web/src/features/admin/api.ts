import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, expectNoContent, unwrap } from '@/lib/api/client';
import type { CreateUserValues, UpdateUserValues } from './schemas';

export const adminUserKeys = {
  all: ['admin', 'users'] as const,
  list: (query: { q: string; page: number }) => [...adminUserKeys.all, query] as const,
};

export const ADMIN_USERS_PAGE_SIZE = 20;

export function useAdminUsers({ q, page }: { q: string; page: number }) {
  return useQuery({
    queryKey: adminUserKeys.list({ q, page }),
    queryFn: () =>
      unwrap(
        api.GET('/admin/users', {
          params: { query: { q: q || undefined, page, limit: ADMIN_USERS_PAGE_SIZE } },
        }),
      ),
    // Keep the table on screen while the next search or page loads.
    placeholderData: keepPreviousData,
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: CreateUserValues) => unwrap(api.POST('/admin/users', { body: values })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminUserKeys.all }),
    meta: { hasInlineErrors: true },
  });
}

export function useUpdateUser(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: UpdateUserValues) =>
      unwrap(api.PATCH('/admin/users/{id}', { params: { path: { id } }, body: values })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminUserKeys.all }),
    meta: { hasInlineErrors: true },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      expectNoContent(api.DELETE('/admin/users/{id}', { params: { path: { id } } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminUserKeys.all }),
  });
}
