'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { FormAlert } from '@/components/form-alert';
import { FormTextField } from '@/components/form-text-field';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { useRegister } from '../api';
import { registerSchema, type RegisterValues } from '../schemas';

export function RegisterForm() {
  const register = useRegister();
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  return (
    <form onSubmit={form.handleSubmit((values) => register.mutate(values))} noValidate>
      <FieldGroup>
        <FormTextField control={form.control} name="name" label="Name" autoComplete="name" autoFocus />
        <FormTextField control={form.control} name="email" label="Email" type="email" autoComplete="email" />
        <FormTextField
          control={form.control}
          name="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          description="At least 8 characters."
        />
        <FormAlert message={register.error?.message} />
        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={register.isPending || register.isSuccess}
        >
          {register.isPending ? 'Creating account…' : 'Create account'}
        </Button>
      </FieldGroup>
    </form>
  );
}
