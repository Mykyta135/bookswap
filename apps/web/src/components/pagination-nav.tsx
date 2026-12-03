import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface PaginationNavProps {
  page: number;
  totalPages: number;
  /** Builds the link for a page, keeping the rest of the URL state (search, sort). */
  hrefFor: (page: number) => string;
}

/** Previous / next links: pages are part of the URL, so they can be shared and survive a reload. */
export function PaginationNav({ page, totalPages, hrefFor }: PaginationNavProps) {
  if (totalPages <= 1) {
    return null;
  }
  const hasPrevious = page > 1;
  const hasNext = page < totalPages;
  const linkClass = (isEnabled: boolean) =>
    cn(buttonVariants({ variant: 'outline' }), !isEnabled && 'pointer-events-none opacity-50');

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-4">
      <Link
        href={hrefFor(page - 1)}
        className={linkClass(hasPrevious)}
        aria-disabled={!hasPrevious}
        tabIndex={hasPrevious ? undefined : -1}
        scroll
      >
        <ChevronLeftIcon aria-hidden /> Previous
      </Link>
      <p className="text-sm text-muted-foreground tabular-nums">
        Page {page} of {totalPages}
      </p>
      <Link
        href={hrefFor(page + 1)}
        className={linkClass(hasNext)}
        aria-disabled={!hasNext}
        tabIndex={hasNext ? undefined : -1}
        scroll
      >
        Next <ChevronRightIcon aria-hidden />
      </Link>
    </nav>
  );
}
