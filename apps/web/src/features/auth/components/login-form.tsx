'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { FormAlert } from '@/components/form-alert';
import { FormTextField } from '@/components/form-text-field';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { useLogin } from '../api';
import { loginSchema, safeRedirectPath, type LoginValues } from '../schemas';

export function LoginForm() {
  const redirectTo = safeRedirectPath(useSearchParams().get('next'));
  const login = useLogin(redirectTo);
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  return (
    <form onSubmit={form.handleSubmit((values) => login.mutate(values))} noValidate>
      <FieldGroup>
        <FormTextField
          control={form.control}
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          autoFocus
        />
        <FormTextField
          control={form.control}
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
        />
        <FormAlert message={login.error?.message} />
        <Button type="submit" size="lg" className="w-full" disabled={login.isPending || login.isSuccess}>
          {login.isPending ? 'Logging in…' : 'Log in'}
        </Button>
      </FieldGroup>
    </form>
  );
}
