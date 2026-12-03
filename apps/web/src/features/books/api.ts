import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, expectNoContent, unwrap } from '@/lib/api/client';
import type { BookValues } from './schemas';

export const bookKeys = {
  all: ['books'] as const,
  mine: (page: number) => [...bookKeys.all, 'mine', page] as const,
};

export const MY_BOOKS_PAGE_SIZE = 24;

export function useMyBooks(page: number) {
  return useQuery({
    queryKey: bookKeys.mine(page),
    queryFn: () => unwrap(api.GET('/me/books', { params: { query: { page, limit: MY_BOOKS_PAGE_SIZE } } })),
  });
}

/** Empty photo field means "no photo": the API wants the key left out on create and null on update. */
const photoOrNull = (photoUrl: string) => photoUrl.trim() || null;

export function useCreateBook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ photoUrl, ...values }: BookValues) =>
      unwrap(api.POST('/me/books', { body: { ...values, photoUrl: photoOrNull(photoUrl) ?? undefined } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bookKeys.all }),
    meta: { hasInlineErrors: true },
  });
}

export function useUpdateBook(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ photoUrl, ...values }: BookValues) =>
      unwrap(
        api.PATCH('/me/books/{id}', {
          params: { path: { id } },
          body: { ...values, photoUrl: photoOrNull(photoUrl) },
        }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bookKeys.all }),
    meta: { hasInlineErrors: true },
  });
}

/** Owners delete their own books; admins can delete anyone's (the API checks which). */
export function useDeleteBook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => expectNoContent(api.DELETE('/books/{id}', { params: { path: { id } } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: bookKeys.all }),
  });
}
