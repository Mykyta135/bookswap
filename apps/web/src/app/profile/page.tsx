import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { PageContainer, PageHeader } from '@/components/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { IncomingRequests } from '@/features/exchange-requests/components/incoming-requests';
import { ProfileForm } from '@/features/profile/components/profile-form';
import { getCurrentUser, getServerApi } from '@/lib/api/server';

export const metadata: Metadata = { title: 'Profile' };

export default function ProfilePage() {
  return (
    <PageContainer>
      <PageHeader title="Profile" description="Your details and the swaps people ask you for." />
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
        <Profile />
      </Suspense>
    </PageContainer>
  );
}

async function Profile() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login?next=/profile');
  }
  const api = await getServerApi();
  const [{ data: books }, { data: requests }] = await Promise.all([
    api.GET('/me/books', { params: { query: { limit: 1 } } }),
    api.GET('/me/exchange-requests/incoming', { params: { query: { limit: 1 } } }),
  ]);

  return (
    <div className="grid gap-8 lg:grid-cols-5 lg:gap-12">
      <section aria-labelledby="details-heading" className="space-y-6 lg:col-span-2">
        <div className="rounded-xl border bg-card p-6">
          <h2 id="details-heading" className="sr-only">
            Your details
          </h2>
          <ProfileForm user={user} />
        </div>
        <dl className="grid grid-cols-2 gap-4">
          <Stat label="Books shared" value={books?.meta.total} />
          <Stat label="Requests received" value={requests?.meta.total} />
        </dl>
      </section>
      <section aria-labelledby="requests-heading" className="space-y-4 lg:col-span-3">
        <h2 id="requests-heading" className="text-xl font-semibold">
          Exchange requests
          {requests && requests.unreadCount > 0 && (
            <span className="ml-2 align-middle font-sans text-sm font-normal text-muted-foreground">
              {requests.unreadCount} new
            </span>
          )}
        </h2>
        <IncomingRequests />
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | undefined }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-heading text-3xl font-semibold tabular-nums">{value ?? '—'}</dd>
    </div>
  );
}
