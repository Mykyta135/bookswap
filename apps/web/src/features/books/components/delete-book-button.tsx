'use client';

import { Trash2Icon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { DeleteBookDialog } from './delete-book-dialog';

/** On the details page: after deleting, the page has nothing to show, so go back to the catalogue. */
export function DeleteBookButton({ book }: { book: { id: string; name: string } }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button variant="destructive" size="lg" onClick={() => setIsOpen(true)}>
        <Trash2Icon aria-hidden /> Delete
      </Button>
      <DeleteBookDialog
        book={book}
        open={isOpen}
        onOpenChange={setIsOpen}
        onDeleted={() => {
          router.replace('/books');
          router.refresh();
        }}
      />
    </>
  );
}
