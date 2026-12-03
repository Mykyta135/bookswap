'use client';

import Image from 'next/image';
import { useState } from 'react';
import { cn } from '@/lib/utils';

// Muted, bookish spines; the colour is picked from the book id, so a book keeps its colour everywhere.
const COVER_COLOURS = [
  'bg-emerald-900 text-emerald-50',
  'bg-amber-800 text-amber-50',
  'bg-sky-900 text-sky-50',
  'bg-rose-900 text-rose-50',
  'bg-stone-700 text-stone-50',
  'bg-teal-800 text-teal-50',
  'bg-indigo-900 text-indigo-50',
  'bg-orange-800 text-orange-50',
];

function coverColour(seed: string): string {
  let hash = 0;
  for (const character of seed) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }
  return COVER_COLOURS[hash % COVER_COLOURS.length] ?? 'bg-stone-700 text-stone-50';
}

interface BookCoverProps {
  book: { id: string; name: string; author: string; photoUrl: string | null };
  /** `sizes` for the image, matching the layout it sits in. */
  sizes: string;
  /** Load early: for the largest cover above the fold. */
  preload?: boolean;
  className?: string;
}

/** A 2:3 cover. Without a photo, or when the photo fails to load, it draws one, so the grid never breaks. */
export function BookCover({ book, sizes, preload = false, className }: BookCoverProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const photoUrl = book.photoUrl !== failedUrl ? book.photoUrl : null;

  return (
    <div className={cn('relative aspect-2/3 overflow-hidden rounded-lg bg-muted', className)}>
      {photoUrl ? (
        <Image
          src={photoUrl}
          alt={book.name}
          fill
          sizes={sizes}
          preload={preload}
          // Covers come from any host the owner links to, so they can't go through the image optimizer.
          unoptimized
          className="object-cover"
          onError={() => setFailedUrl(photoUrl)}
        />
      ) : (
        <GeneratedCover seed={book.id} name={book.name} author={book.author} />
      )}
    </div>
  );
}

export function GeneratedCover({ seed, name, author }: { seed: string; name: string; author: string }) {
  return (
    <div
      role="img"
      aria-label={name}
      className={cn(
        '@container absolute inset-0 flex flex-col justify-between p-3 @2xs:p-8',
        coverColour(seed),
      )}
    >
      <div className="h-px w-1/3 bg-current opacity-40" />
      <div className="space-y-2">
        <p className="line-clamp-4 font-heading wrap-break-word hyphens-auto text-lg leading-tight font-semibold @2xs:text-4xl">
          {name}
        </p>
        <p className="line-clamp-2 text-xs opacity-80 @2xs:text-base">{author}</p>
      </div>
      <div className="h-px w-full bg-current opacity-20" />
    </div>
  );
}
