import type { Metadata } from 'next';
import Link from 'next/link';
import { ResetPasswordForm } from '@/features/auth/components/reset-password-form';

// The URL carries a one-time token: keep it out of search results.
export const metadata: Metadata = { title: 'Choose a new password', robots: { index: false } };

export default function ResetPasswordPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold">Choose a new password</h1>
        <p className="text-sm text-muted-foreground">
          You’ll be signed out everywhere, then log in with the new one.
        </p>
      </div>
      <ResetPasswordForm />
      <p className="text-sm text-muted-foreground">
        Link expired?{' '}
        <Link href="/forgot-password" className="font-medium text-primary underline-offset-4 hover:underline">
          Ask for a new one
        </Link>
      </p>
    </div>
  );
}
