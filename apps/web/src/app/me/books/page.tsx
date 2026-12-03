import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageContainer } from '@/components/page-header';
import { BookGridSkeleton } from '@/features/books/components/book-card';
import { MyBooks } from '@/features/books/components/my-books';

export const metadata: Metadata = { title: 'My books' };

export default function MyBooksPage() {
  return (
    <PageContainer>
      <Suspense fallback={<BookGridSkeleton count={6} />}>
        <MyBooks />
      </Suspense>
    </PageContainer>
  );
}
