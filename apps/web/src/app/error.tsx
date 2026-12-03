'use client';

import { CloudOffIcon } from 'lucide-react';
import Link from 'next/link';
import { EmptyState } from '@/components/empty-state';
import { PageContainer } from '@/components/page-header';
import { Button, buttonVariants } from '@/components/ui/button';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <PageContainer>
      <EmptyState
        icon={CloudOffIcon}
        title="Something went wrong"
        description="We couldn’t load this page. It’s probably temporary — try again in a moment."
        action={
          <div className="flex gap-2">
            <Button onClick={reset}>Try again</Button>
            <Link href="/books" className={buttonVariants({ variant: 'outline' })}>
              Back to books
            </Link>
          </div>
        }
      />
    </PageContainer>
  );
}
