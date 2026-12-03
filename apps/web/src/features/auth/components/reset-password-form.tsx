'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { FormAlert } from '@/components/form-alert';
import { FormTextField } from '@/components/form-text-field';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { useResetPassword } from '../api';
import { resetPasswordSchema, type ResetPasswordValues } from '../schemas';

export function ResetPasswordForm() {
  const reset = useResetPassword();
  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '' },
  });

  return (
    <form onSubmit={form.handleSubmit((values) => reset.mutate(values))} noValidate>
      <FieldGroup>
        <FormTextField
          control={form.control}
          name="password"
          label="New password"
          type="password"
          autoComplete="new-password"
          description="At least 8 characters."
          autoFocus
        />
        <FormAlert message={reset.error?.message} />
        <Button type="submit" size="lg" className="w-full" disabled={reset.isPending || reset.isSuccess}>
          {reset.isPending ? 'Saving…' : 'Set new password'}
        </Button>
      </FieldGroup>
    </form>
  );
}
