import Link from 'next/link';
import type { ReactNode } from 'react';
import { UserAvatar } from '@/components/user-avatar';
import { Skeleton } from '@/components/ui/skeleton';
import type { Book } from '@/lib/api/types';
import { BookCover } from './book-cover';

const COVER_SIZES = '(min-width: 1280px) 180px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw';

interface BookCardProps {
  book: Book;
  /** Owner line; hidden on pages that list only your own books. */
  showOwner?: boolean;
  /** Extra controls (a menu) shown over the cover. */
  actions?: ReactNode;
  isAboveFold?: boolean;
  /** Position in the grid; staggers the card's fade-in. */
  index?: number;
}

/** Only the first cards are staggered, so the last one never waits long. */
const MAX_STAGGERED_CARDS = 12;
const STAGGER_STEP_MS = 30;

/** Cards in the grid's first row at its widest (6 columns); see `isAboveFold`. */
export const ABOVE_FOLD_CARDS = 6;

export function BookCard({ book, showOwner = true, actions, isAboveFold = false, index = 0 }: BookCardProps) {
  return (
    <article
      className="group relative flex flex-col gap-3 duration-300 ease-out fill-mode-both motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1"
      style={{ animationDelay: `${Math.min(index, MAX_STAGGERED_CARDS - 1) * STAGGER_STEP_MS}ms` }}
    >
      <Link href={`/books/${book.id}`} className="flex flex-col gap-3 rounded-lg outline-offset-4">
        <BookCover
          book={book}
          sizes={COVER_SIZES}
          isDecorative
          isAboveFold={isAboveFold}
          className="shadow-xs transition duration-150 ease-out group-hover:shadow-md group-has-focus-visible:shadow-md motion-safe:group-hover:-translate-y-1 motion-safe:group-has-focus-visible:-translate-y-1"
        />
        <div className="space-y-0.5">
          <h2 className="line-clamp-2 font-sans text-sm leading-snug font-semibold tracking-normal transition-colors group-hover:text-primary group-has-focus-visible:text-primary">
            {book.name}
          </h2>
          <p className="line-clamp-1 text-sm text-muted-foreground">{book.author}</p>
        </div>
      </Link>
      {showOwner && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <UserAvatar user={book.owner} className="size-5" />
          <span className="truncate">{book.owner.name}</span>
        </div>
      )}
      {actions && <div className="absolute top-2 right-2">{actions}</div>}
    </article>
  );
}

export function BookGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {children}
    </div>
  );
}

export function BookGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <BookGrid>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex flex-col gap-3">
          <Skeleton className="aspect-2/3 w-full rounded-lg" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ))}
    </BookGrid>
  );
}
