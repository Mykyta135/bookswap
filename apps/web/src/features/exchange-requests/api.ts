import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, expectNoContent, unwrap } from '@/lib/api/client';

export const exchangeRequestKeys = {
  all: ['exchange-requests'] as const,
  incoming: (page: number) => [...exchangeRequestKeys.all, 'incoming', page] as const,
};

export function useRequestExchange(bookId: string) {
  return useMutation({
    mutationFn: () => unwrap(api.POST('/books/{id}/exchange-requests', { params: { path: { id: bookId } } })),
    // The button shows "already requested" and "add a book first" itself.
    meta: { hasInlineErrors: true },
  });
}

export function useIncomingRequests(page: number) {
  return useQuery({
    queryKey: exchangeRequestKeys.incoming(page),
    queryFn: () =>
      unwrap(api.GET('/me/exchange-requests/incoming', { params: { query: { page, limit: 10 } } })),
  });
}

export function useMarkRequestRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      expectNoContent(api.PATCH('/me/exchange-requests/{id}/read', { params: { path: { id } } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: exchangeRequestKeys.all }),
  });
}
