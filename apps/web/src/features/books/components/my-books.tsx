'use client';

import { BookPlusIcon, EllipsisVerticalIcon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { createSerializer, parseAsInteger, useQueryState } from 'nuqs';
import { useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { PaginationNav } from '@/components/pagination-nav';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { OwnBook } from '@/lib/api/types';
import { pluralize } from '@/lib/format';
import { useMyBooks } from '../api';
import { ABOVE_FOLD_CARDS, BookCard, BookGrid, BookGridSkeleton } from './book-card';
import { BookFormDialog } from './book-form-dialog';
import { DeleteBookDialog } from './delete-book-dialog';

const pageParser = parseAsInteger.withDefault(1);
const serializePage = createSerializer({ page: pageParser });

type Dialog = { kind: 'create' } | { kind: 'edit'; book: OwnBook } | { kind: 'delete'; book: OwnBook } | null;

export function MyBooks() {
  const [page] = useQueryState('page', pageParser);
  const { data, isPending, isError, refetch } = useMyBooks(page);
  const [dialog, setDialog] = useState<Dialog>(null);
  const closeDialog = (open: boolean) => !open && setDialog(null);

  const addButton = (
    <Button size="lg" onClick={() => setDialog({ kind: 'create' })}>
      <PlusIcon aria-hidden /> Add book
    </Button>
  );

  return (
    <>
      <PageHeader
        title="My books"
        description={data ? `${pluralize(data.meta.total, 'book')} you can swap` : 'Books you can swap'}
        actions={data && data.meta.total > 0 && addButton}
      />

      {isPending ? (
        <BookGridSkeleton count={6} />
      ) : isError ? (
        <EmptyState
          icon={BookPlusIcon}
          title="Couldn’t load your books"
          action={
            <Button variant="outline" onClick={() => refetch()}>
              Try again
            </Button>
          }
        />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={BookPlusIcon}
          title="No books yet"
          description="Add the books you’re ready to give away. You need at least one to ask for a swap."
          action={addButton}
        />
      ) : (
        <>
          <BookGrid>
            {data.items.map((book, index) => (
              <BookCard
                key={book.id}
                book={book}
                showOwner={false}
                isAboveFold={index < ABOVE_FOLD_CARDS}
                actions={
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          size="icon-sm"
                          variant="secondary"
                          className="shadow-sm"
                          aria-label={`Actions for ${book.name}`}
                        />
                      }
                    >
                      <EllipsisVerticalIcon />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setDialog({ kind: 'edit', book })}>
                        <PencilIcon /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => setDialog({ kind: 'delete', book })}
                      >
                        <Trash2Icon /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                }
              />
            ))}
          </BookGrid>
          <PaginationNav
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            hrefFor={(target) => `/me/books${serializePage({ page: target === 1 ? null : target })}`}
          />
        </>
      )}

      <BookFormDialog
        open={dialog?.kind === 'create' || dialog?.kind === 'edit'}
        book={dialog?.kind === 'edit' ? dialog.book : undefined}
        onOpenChange={closeDialog}
      />
      {dialog?.kind === 'delete' && <DeleteBookDialog book={dialog.book} open onOpenChange={closeDialog} />}
    </>
  );
}
