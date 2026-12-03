'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { FormAlert } from '@/components/form-alert';
import { FormTextField } from '@/components/form-text-field';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FieldGroup } from '@/components/ui/field';
import { ImageUploadButton } from '@/features/uploads/components/image-upload-button';
import type { OwnBook } from '@/lib/api/types';
import { useCreateBook, useUpdateBook } from '../api';
import { bookSchema, type BookValues } from '../schemas';
import { BookCover } from './book-cover';

interface BookFormDialogProps {
  /** The book to edit; without it the dialog adds a new one. */
  book?: OwnBook;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BookFormDialog({ book, open, onOpenChange }: BookFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{book ? 'Edit book' : 'Add a book'}</DialogTitle>
          <DialogDescription>
            {book ? 'Changes show up in the catalogue right away.' : 'Others will find it in the catalogue.'}
          </DialogDescription>
        </DialogHeader>
        {/* Keyed so the form starts fresh for each book and each time it opens. */}
        {open && <BookForm key={book?.id ?? 'new'} book={book} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function BookForm({ book, onDone }: { book?: OwnBook; onDone: () => void }) {
  const createBook = useCreateBook();
  const updateBook = useUpdateBook(book?.id ?? '');
  const mutation = book ? updateBook : createBook;

  const form = useForm<BookValues>({
    resolver: zodResolver(bookSchema),
    defaultValues: { name: book?.name ?? '', author: book?.author ?? '', photoUrl: book?.photoUrl ?? '' },
  });
  const [name, author, photoUrl] = useWatch({ control: form.control, name: ['name', 'author', 'photoUrl'] });
  const isPhotoUrlValid = bookSchema.shape.photoUrl.safeParse(photoUrl).success;

  const onSubmit = (values: BookValues) =>
    mutation.mutate(values, {
      onSuccess: (saved) => {
        toast.success(book ? `“${saved.name}” updated` : `“${saved.name}” added to your books`);
        onDone();
      },
    });

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
      <div className="grid gap-6 sm:grid-cols-3">
        <div className="hidden sm:block">
          <BookCover
            book={{
              id: book?.id ?? 'preview',
              name: name || 'Title',
              author: author || 'Author',
              photoUrl: isPhotoUrlValid && photoUrl ? photoUrl : null,
            }}
            sizes="160px"
          />
          <p className="mt-2 text-center text-xs text-muted-foreground">Preview</p>
        </div>
        <FieldGroup className="sm:col-span-2">
          <FormTextField control={form.control} name="name" label="Title" autoFocus />
          <FormTextField control={form.control} name="author" label="Author" />
          <FormTextField
            control={form.control}
            name="photoUrl"
            label="Cover photo link"
            type="url"
            autoComplete="url"
            inputMode="url"
            placeholder="https://"
            description="Optional: paste a link or upload a photo. Without one we draw a cover."
          />
          <ImageUploadButton
            label="Upload a photo"
            onUploaded={(url) => form.setValue('photoUrl', url, { shouldDirty: true, shouldValidate: true })}
          />
          <FormAlert message={mutation.error?.message} />
        </FieldGroup>
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Saving…' : book ? 'Save changes' : 'Add book'}
        </Button>
      </DialogFooter>
    </form>
  );
}
