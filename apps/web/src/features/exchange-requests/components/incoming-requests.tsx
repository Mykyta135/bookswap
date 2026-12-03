'use client';

import { CheckIcon, InboxIcon, MailIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useIncomingRequests, useMarkRequestRead } from '../api';

export function IncomingRequests() {
  const [page, setPage] = useState(1);
  const { data, isPending, isError, refetch } = useIncomingRequests(page);
  const markRead = useMarkRequestRead();
  const router = useRouter();

  if (isPending) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-24 w-full rounded-xl" />
        ))}
      </div>
    );
  }
  if (isError) {
    return (
      <EmptyState
        icon={InboxIcon}
        title="Couldn’t load your requests"
        action={
          <Button variant="outline" onClick={() => refetch()}>
            Try again
          </Button>
        }
      />
    );
  }
  if (data.items.length === 0) {
    return (
      <EmptyState
        icon={InboxIcon}
        title="No requests yet"
        description="When someone wants one of your books, it shows up here and in your email."
      />
    );
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {data.items.map((request) => {
          const isUnread = request.readAt === null;
          return (
            <li
              key={request.id}
              className={cn(
                'rounded-xl border bg-card p-4',
                isUnread && 'border-primary/30 bg-emerald-50/40',
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="text-sm">
                    <span className="font-medium">{request.requester.name}</span> wants{' '}
                    <Link
                      href={`/books/${request.book.id}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {request.book.name}
                    </Link>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {request.book.author} · {formatDate(request.createdAt)}
                  </p>
                </div>
                {isUnread && <Badge>New</Badge>}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={`mailto:${request.requester.email}?subject=${encodeURIComponent(`Swap for “${request.book.name}”`)}`}
                  className={buttonVariants({ variant: 'outline', size: 'sm' })}
                >
                  <MailIcon aria-hidden /> Reply by email
                </a>
                {isUnread && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={markRead.isPending && markRead.variables === request.id}
                    // Refresh too: the header badge comes from the server render.
                    onClick={() => markRead.mutate(request.id, { onSuccess: () => router.refresh() })}
                  >
                    <CheckIcon aria-hidden /> Mark as read
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {data.meta.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Newer
          </Button>
          <span className="tabular-nums">
            Page {page} of {data.meta.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= data.meta.totalPages}
            onClick={() => setPage(page + 1)}
          >
            Older
          </Button>
        </div>
      )}
    </div>
  );
}
