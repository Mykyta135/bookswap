import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PageContainer } from '@/components/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { UsersTable } from '@/features/admin/components/users-table';
import { getCurrentUser } from '@/lib/api/server';

export const metadata: Metadata = { title: 'Admin' };

export default function AdminPage() {
  return (
    <PageContainer>
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
        <AdminUsers />
      </Suspense>
    </PageContainer>
  );
}

async function AdminUsers() {
  const user = await getCurrentUser();
  // A 404 rather than 403: non-admins don't learn the page exists. The API enforces the role anyway.
  if (user?.role !== 'ADMIN') {
    notFound();
  }
  return <UsersTable currentUserId={user.id} />;
}
