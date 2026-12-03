'use client';

import Image from 'next/image';
import { useState } from 'react';
import { cn } from '@/lib/utils';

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
  /** Load early: for the one largest cover on a page (the details page). */
  preload?: boolean;
  /** In the first row of a grid: which card is the largest paint depends on the screen, so load them all now. */
  isAboveFold?: boolean;
  /** Next to a visible title (a card): screen readers would otherwise read the name twice. */
  isDecorative?: boolean;
  className?: string;
}

export function BookCover({
  book,
  sizes,
  preload = false,
  isAboveFold = false,
  isDecorative = false,
  className,
}: BookCoverProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const photoUrl = book.photoUrl !== failedUrl ? book.photoUrl : null;

  return (
    <div className={cn('relative aspect-2/3 overflow-hidden rounded-lg bg-muted', className)}>
      {photoUrl ? (
        <Image
          src={photoUrl}
          alt={isDecorative ? '' : book.name}
          fill
          sizes={sizes}
          preload={preload}
          loading={isAboveFold ? 'eager' : undefined}
          // Covers come from any host the owner links to, so they can't go through the image optimizer.
          unoptimized
          className="object-cover"
          onError={() => setFailedUrl(photoUrl)}
        />
      ) : (
        <GeneratedCover seed={book.id} name={book.name} author={book.author} isDecorative={isDecorative} />
      )}
    </div>
  );
}

interface GeneratedCoverProps {
  seed: string;
  name: string;
  author: string;
  isDecorative?: boolean;
}

export function GeneratedCover({ seed, name, author, isDecorative = false }: GeneratedCoverProps) {
  return (
    <div
      {...(isDecorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': name })}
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
