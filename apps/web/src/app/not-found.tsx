import { BookXIcon } from 'lucide-react';
import Link from 'next/link';
import { EmptyState } from '@/components/empty-state';
import { PageContainer } from '@/components/page-header';
import { buttonVariants } from '@/components/ui/button';

export default function NotFound() {
  return (
    <PageContainer>
      <EmptyState
        icon={BookXIcon}
        title="This page isn’t on the shelf"
        description="The book may have been removed, or the link is wrong."
        action={
          <Link href="/books" className={buttonVariants()}>
            Browse books
          </Link>
        }
      />
    </PageContainer>
  );
}
