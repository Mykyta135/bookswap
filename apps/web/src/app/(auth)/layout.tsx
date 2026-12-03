import { Suspense, type ReactNode } from 'react';
import { RedirectSignedIn } from '@/features/auth/components/redirect-signed-in';
import { GeneratedCover } from '@/features/books/components/book-cover';

// Decorative only: generated covers, so the sign-in page needs no network images.
const COLLAGE = [
  { seed: 'a3', name: 'The Left Hand of Darkness', author: 'Ursula K. Le Guin' },
  { seed: 'b1', name: 'Kobzar', author: 'Taras Shevchenko' },
  { seed: 'c7', name: 'Middlemarch', author: 'George Eliot' },
  { seed: 'd2', name: 'Solaris', author: 'Stanisław Lem' },
  { seed: 'e5', name: 'The Master and Margarita', author: 'Mikhail Bulgakov' },
  { seed: 'f4', name: 'Beloved', author: 'Toni Morrison' },
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid flex-1 lg:grid-cols-2">
      <Suspense>
        <RedirectSignedIn />
      </Suspense>
      <div className="flex items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-sm">{children}</div>
      </div>
      <div
        aria-hidden
        className="hidden overflow-hidden border-l bg-stone-100 lg:flex lg:items-center lg:justify-center"
      >
        <div className="grid w-full max-w-md -rotate-3 grid-cols-3 gap-4 p-8">
          {COLLAGE.map((book) => (
            <div
              key={book.seed}
              className="relative aspect-2/3 overflow-hidden rounded-lg shadow-sm even:translate-y-6"
            >
              <GeneratedCover {...book} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
