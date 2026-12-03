import { ArrowLeftIcon, InfoIcon } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense, cache, type ReactNode } from 'react';
import { PageContainer } from '@/components/page-header';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { UserAvatar } from '@/components/user-avatar';
import { BookCover } from '@/features/books/components/book-cover';
import { DeleteBookButton } from '@/features/books/components/delete-book-button';
import { ExchangeRequestButton } from '@/features/exchange-requests/components/exchange-request-button';
import { getCurrentUser, getServerApi } from '@/lib/api/server';
import type { Book, User } from '@/lib/api/types';
import { formatDate } from '@/lib/format';

// Cached per request, so the tab title and the page share one API call.
const getBook = cache(async (id: string) => {
  const api = await getServerApi();
  return api.GET('/books/{id}', { params: { path: { id } } });
});

export async function generateMetadata({ params }: PageProps<'/books/[id]'>): Promise<Metadata> {
  const { data: book } = await getBook((await params).id);
  if (!book) {
    return {};
  }
  const description = `${book.name} by ${book.author}, shared by ${book.owner.name}. Ask for a swap on BookSwap.`;
  return {
    title: book.name,
    description,
    // A shared link previews with the cover in chats and social posts.
    openGraph: { title: book.name, description, ...(book.photoUrl && { images: [book.photoUrl] }) },
  };
}

export default function BookPage({ params }: PageProps<'/books/[id]'>) {
  return (
    <PageContainer>
      <Link
        href="/books"
        className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" aria-hidden /> All books
      </Link>
      <Suspense fallback={<BookDetailsSkeleton />}>
        <BookDetails params={params} />
      </Suspense>
    </PageContainer>
  );
}

async function BookDetails({ params }: Pick<PageProps<'/books/[id]'>, 'params'>) {
  const { id } = await params;
  const [{ data: book, response }, user] = await Promise.all([getBook(id), getCurrentUser()]);
  if (!book) {
    // 400: the id isn't a UUID, so no such book either.
    if (response.status === 404 || response.status === 400) {
      notFound();
    }
    throw new Error(`Could not load book ${id}: ${response.status}`);
  }

  return (
    <article className="grid gap-8 duration-300 ease-out motion-safe:animate-in motion-safe:fade-in md:grid-cols-5 md:gap-12 lg:gap-16">
      <BookCover
        book={book}
        sizes="(min-width: 768px) 40vw, 100vw"
        preload
        className="w-full max-w-sm md:col-span-2 md:max-w-none"
      />
      <div className="flex min-w-0 flex-col gap-8 md:col-span-3">
        <header className="space-y-3">
          <h1 className="text-4xl leading-tight font-semibold wrap-break-word sm:text-5xl">{book.name}</h1>
          <p className="text-lg text-muted-foreground">{book.author}</p>
        </header>

        <dl className="grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-2">
          <div className="space-y-1">
            <dt className="text-xs text-muted-foreground">Shared by</dt>
            <dd className="flex items-center gap-2 text-sm font-medium">
              <UserAvatar user={book.owner} className="size-6" />
              {book.owner.name}
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-xs text-muted-foreground">Added</dt>
            <dd className="text-sm font-medium">{formatDate(book.createdAt)}</dd>
          </div>
        </dl>

        <BookActions book={book} user={user} />
      </div>
    </article>
  );
}

async function BookActions({ book, user }: { book: Book; user: User | null }) {
  if (!user) {
    return (
      <Link
        href={`/login?next=/books/${book.id}`}
        className={buttonVariants({ size: 'lg', className: 'w-fit' })}
      >
        Log in to request an exchange
      </Link>
    );
  }

  const isOwner = user.id === book.owner.id;
  const deleteButton = (isOwner || user.role === 'ADMIN') && <DeleteBookButton book={book} />;

  if (isOwner) {
    return (
      <ActionRow note="This is your book. Others can find it in the catalogue and ask you for it.">
        <Link href="/me/books" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
          Manage my books
        </Link>
        {deleteButton}
      </ActionRow>
    );
  }

  // The owner gets the list of your books, so you need at least one to offer.
  const api = await getServerApi();
  const { data: ownBooks } = await api.GET('/me/books', { params: { query: { limit: 1 } } });
  if (ownBooks?.meta.total === 0) {
    return (
      <ActionRow note="Add a book you can offer first: the owner sees your books in the request.">
        <Link href="/me/books" className={buttonVariants({ size: 'lg' })}>
          Add a book to offer
        </Link>
        {deleteButton}
      </ActionRow>
    );
  }

  return (
    <ActionRow note={`${book.owner.name} gets an email with your name, email and the books you can offer.`}>
      <ExchangeRequestButton bookId={book.id} ownerName={book.owner.name} />
      {deleteButton}
    </ActionRow>
  );
}

function ActionRow({ note, children }: { note: string; children: ReactNode }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start gap-2">{children}</div>
      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
        {note}
      </p>
    </div>
  );
}

function BookDetailsSkeleton() {
  return (
    <div className="grid gap-8 md:grid-cols-5 md:gap-12 lg:gap-16">
      <Skeleton className="aspect-2/3 w-full max-w-sm rounded-lg md:col-span-2 md:max-w-none" />
      <div className="space-y-4 md:col-span-3">
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-10 w-48" />
      </div>
    </div>
  );
}
