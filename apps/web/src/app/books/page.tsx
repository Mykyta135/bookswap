import { LibraryIcon, SearchXIcon } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { EmptyState } from '@/components/empty-state';
import { PageContainer, PageHeader } from '@/components/page-header';
import { PaginationNav } from '@/components/pagination-nav';
import { buttonVariants } from '@/components/ui/button';
import {
  ABOVE_FOLD_CARDS,
  BookCard,
  BookGrid,
  BookGridSkeleton,
} from '@/features/books/components/book-card';
import { BookSearchToolbar } from '@/features/books/components/book-search-toolbar';
import { BOOKS_PAGE_SIZE, loadBookSearchParams, serializeBookSearch } from '@/features/books/search-params';
import { getServerApi } from '@/lib/api/server';
import { pluralize } from '@/lib/format';

export const metadata: Metadata = { title: 'Browse books' };

export default function BooksPage({ searchParams }: PageProps<'/books'>) {
  return (
    <PageContainer>
      <PageHeader title="Browse books" description="Find a book you want and ask its owner for a swap." />
      <Suspense>
        <BookSearchToolbar />
      </Suspense>
      <Suspense fallback={<BookGridSkeleton />}>
        <BookResults searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}

async function BookResults({ searchParams }: Pick<PageProps<'/books'>, 'searchParams'>) {
  const search = await loadBookSearchParams(searchParams);
  const api = await getServerApi();
  const { data, error } = await api.GET('/books', {
    params: {
      query: {
        q: search.q || undefined,
        sort: search.sort,
        order: search.order,
        page: search.page,
        limit: BOOKS_PAGE_SIZE,
      },
    },
  });
  if (!data) {
    throw new Error('Could not load books', { cause: error });
  }

  const { items, meta } = data;
  if (items.length === 0) {
    return search.q ? (
      <EmptyState
        icon={SearchXIcon}
        title={`Nothing found for “${search.q}”`}
        description="Check the spelling, or search by the author instead."
        action={
          <Link href="/books" className={buttonVariants({ variant: 'outline' })}>
            Clear search
          </Link>
        }
      />
    ) : (
      <EmptyState
        icon={LibraryIcon}
        title="No books yet"
        description="Be the first to share one."
        action={
          <Link href="/me/books" className={buttonVariants()}>
            Add a book
          </Link>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <p className="-mt-4 text-sm text-muted-foreground" aria-live="polite">
        {pluralize(meta.total, 'book')}
        {search.q && ` for “${search.q}”`}
      </p>
      <BookGrid>
        {items.map((book, index) => (
          <BookCard key={book.id} book={book} isAboveFold={index < ABOVE_FOLD_CARDS} />
        ))}
      </BookGrid>
      <PaginationNav
        page={meta.page}
        totalPages={meta.totalPages}
        hrefFor={(page) => `/books${serializeBookSearch({ ...search, page: page === 1 ? null : page })}`}
      />
    </div>
  );
}
