import Link from 'next/link';
import { Suspense } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { UserMenu } from '@/features/auth/components/user-menu';
import { getCurrentUser, getServerApi } from '@/lib/api/server';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Link href="/books" className="font-heading text-xl font-semibold tracking-tight">
          BookSwap
        </Link>
        <nav aria-label="Main" className="flex items-center gap-4 text-sm text-muted-foreground">
          <Link href="/books" className="transition-colors hover:text-foreground">
            Browse
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {/* The session lives in cookies, so this part renders per request while the rest is static. */}
          <Suspense fallback={<Skeleton className="size-8 rounded-full" />}>
            <HeaderAccount />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

async function HeaderAccount() {
  const user = await getCurrentUser();
  if (user) {
    const api = await getServerApi();
    const { data: requests } = await api.GET('/me/exchange-requests/incoming', {
      params: { query: { limit: 1 } },
    });
    return (
      <>
        <Link
          href="/me/books"
          className={buttonVariants({ variant: 'ghost', className: 'hidden sm:inline-flex' })}
        >
          My books
        </Link>
        <UserMenu user={user} unreadRequests={requests?.unreadCount ?? 0} />
      </>
    );
  }
  return (
    <>
      <Link href="/login" className={buttonVariants({ variant: 'ghost' })}>
        Log in
      </Link>
      <Link href="/register" className={buttonVariants()}>
        Sign up
      </Link>
    </>
  );
}
