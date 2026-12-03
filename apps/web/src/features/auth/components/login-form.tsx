'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { FormAlert } from '@/components/form-alert';
import { FormTextField } from '@/components/form-text-field';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { useLogin } from '../api';
import { loginSchema, type LoginValues } from '../schemas';

export function LoginForm() {
  const login = useLogin();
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
        <Link
          href="/forgot-password"
          className="-mt-3 self-end text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Forgot your password?
        </Link>
        <FormAlert message={login.error?.message} />
        <Button type="submit" size="lg" className="w-full" disabled={login.isPending || login.isSuccess}>
          {login.isPending ? 'Logging in…' : 'Log in'}
        </Button>
      </FieldGroup>
    </form>
  );
}
