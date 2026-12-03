import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { RedirectSignedIn } from '@/features/auth/components/redirect-signed-in';
import { RegisterForm } from '@/features/auth/components/register-form';

export const metadata: Metadata = { title: 'Create account' };

export default function RegisterPage() {
  return (
    <div className="space-y-8">
      <Suspense>
        <RedirectSignedIn />
      </Suspense>
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold">Join BookSwap</h1>
        <p className="text-sm text-muted-foreground">
          Add the books you’re done with and ask for the ones you want next.
        </p>
      </div>
      <RegisterForm />
      <p className="text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
