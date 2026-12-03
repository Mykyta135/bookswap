'use client';

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { isApiError } from '@/lib/api/errors';

function createQueryClient(router: ReturnType<typeof useRouter>) {
  // A 401 here means the session is gone for good (the proxy already tried to refresh it).
  const onSessionExpired = (error: Error) => {
    if (isApiError(error, 401)) {
      const next = `${window.location.pathname}${window.location.search}`;
      router.replace(`/login?next=${encodeURIComponent(next)}`);
    }
  };

  return new QueryClient({
    queryCache: new QueryCache({ onError: onSessionExpired }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        onSessionExpired(error);
        // Forms show their own errors inline; everything else gets a toast.
        if (!mutation.meta?.hasInlineErrors) {
          toast.error(error.message);
        }
      },
    }),
    defaultOptions: {
      // The default pauses requests while offline, which leaves a spinner with no explanation.
      mutations: { networkMode: 'always' },
      queries: {
        networkMode: 'always',
        staleTime: 30_000,
        // A 4xx won't fix itself on retry; network blips and 5xx might.
        retry: (failureCount, error) => failureCount < 2 && !(isApiError(error) && error.status < 500),
      },
    },
  });
}

export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [queryClient] = useState(() => createQueryClient(router));
  return (
    <QueryClientProvider client={queryClient}>
      <NuqsAdapter>{children}</NuqsAdapter>
      {/* Top, because on phones a full-width bottom toast covers the action buttons that triggered it. */}
      <Toaster position="top-center" />
    </QueryClientProvider>
  );
}
