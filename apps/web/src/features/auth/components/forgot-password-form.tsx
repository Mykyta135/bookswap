'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { MailCheckIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { FormAlert } from '@/components/form-alert';
import { FormTextField } from '@/components/form-text-field';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { useForgotPassword } from '../api';
import { forgotPasswordSchema, type ForgotPasswordValues } from '../schemas';

export function ForgotPasswordForm() {
  const forgot = useForgotPassword();
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  if (forgot.isSuccess) {
    // The same words for every address: the API doesn't say whether it has an account.
    return (
      <div role="status" className="flex gap-3 rounded-xl border bg-card p-4 text-sm">
        <MailCheckIcon className="size-5 shrink-0 text-primary" aria-hidden />
        <p>
          If <strong>{forgot.variables.email}</strong> has an account, a link to choose a new password is on
          its way. It works once, for 30 minutes.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit((values) => forgot.mutate(values))} noValidate>
      <FieldGroup>
        <FormTextField
          control={form.control}
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          autoFocus
        />
        <FormAlert message={forgot.error?.message} />
        <Button type="submit" size="lg" className="w-full" disabled={forgot.isPending}>
          {forgot.isPending ? 'Sending…' : 'Send reset link'}
        </Button>
      </FieldGroup>
    </form>
  );
}
