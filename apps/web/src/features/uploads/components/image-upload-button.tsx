'use client';

import { LoaderCircleIcon, UploadIcon } from 'lucide-react';
import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { IMAGE_TYPES, useUploadImage } from '../api';

interface ImageUploadButtonProps {
  /** Receives the public URL of the uploaded image. */
  onUploaded: (url: string) => void;
  label?: string;
}

/** Picks an image, uploads it, and hands back its URL: the form then treats it like a pasted link. */
export function ImageUploadButton({ onUploaded, label = 'Upload' }: ImageUploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const upload = useUploadImage();

  return (
    <div className="space-y-1">
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Reset, so choosing the same file again still fires a change.
          event.target.value = '';
          if (file) {
            upload.mutate(file, { onSuccess: onUploaded });
          }
        }}
      />
      <Button
        type="button"
        variant="outline"
        disabled={upload.isPending}
        onClick={() => inputRef.current?.click()}
      >
        {upload.isPending ? (
          <LoaderCircleIcon className="animate-spin" aria-hidden />
        ) : (
          <UploadIcon aria-hidden />
        )}
        {upload.isPending ? 'Uploading…' : label}
      </Button>
      {upload.error && (
        <p role="alert" className="text-sm text-destructive">
          {upload.error.message}
        </p>
      )}
    </div>
  );
}
