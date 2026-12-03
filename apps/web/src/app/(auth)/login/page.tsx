import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { LoginForm } from '@/features/auth/components/login-form';
import { RedirectSignedIn } from '@/features/auth/components/redirect-signed-in';

export const metadata: Metadata = { title: 'Log in' };

export default function LoginPage() {
  return (
    <div className="space-y-8">
      <Suspense>
        <RedirectSignedIn />
      </Suspense>
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold">Welcome back</h1>
        <p className="text-sm text-muted-foreground">Log in to swap books with other readers.</p>
      </div>
      <LoginForm />
      <p className="text-sm text-muted-foreground">
        New here?{' '}
        <Link href="/register" className="font-medium text-primary underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
