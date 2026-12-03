import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { api, expectNoContent } from '@/lib/api/client';
import { toApiError, toNetworkError } from '@/lib/api/errors';
import type { User } from '@/lib/api/types';
import {
  safeRedirectPath,
  type ForgotPasswordValues,
  type LoginValues,
  type RegisterValues,
  type ResetPasswordValues,
} from './schemas';

// Read when the sign-in succeeds, not while rendering: the forms then need no Suspense boundary,
// render in the static shell and don't shift the page when they appear.
const nextPathFromUrl = () => safeRedirectPath(new URLSearchParams(window.location.search).get('next'));

// Sign-in routes belong to the BFF (they set cookies), so they are not in the generated API client.
async function postSession(path: string, body?: unknown): Promise<Response> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => {
    throw toNetworkError();
  });
  if (!response.ok) {
    throw toApiError(response.status, await response.json().catch(() => null));
  }
  return response;
}

const signIn = async (path: string, values: LoginValues | RegisterValues): Promise<User> => {
  const { user }: { user: User } = await (await postSession(path, values)).json();
  return user;
};

function useSessionChanged() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return (destination: string) => {
    queryClient.clear();
    router.replace(destination);
    router.refresh();
  };
}

export function useLogin() {
  const onSessionChanged = useSessionChanged();
  return useMutation({
    mutationFn: (values: LoginValues) => signIn('/api/auth/login', values),
    meta: { hasInlineErrors: true },
    onSuccess: () => onSessionChanged(nextPathFromUrl()),
  });
}

export function useRegister() {
  const onSessionChanged = useSessionChanged();
  return useMutation({
    mutationFn: (values: RegisterValues) => signIn('/api/auth/register', values),
    meta: { hasInlineErrors: true },
    onSuccess: () => onSessionChanged(nextPathFromUrl()),
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (body: ForgotPasswordValues) => expectNoContent(api.POST('/auth/forgot-password', { body })),
    meta: { hasInlineErrors: true },
  });
}

export function useResetPassword() {
  const onSessionChanged = useSessionChanged();
  return useMutation({
    // The token comes from the emailed link; read at submit time, like `?next=` above.
    mutationFn: async ({ password }: ResetPasswordValues) => {
      const token = new URLSearchParams(window.location.search).get('token') ?? '';
      await expectNoContent(api.POST('/auth/reset-password', { body: { token, password } }));
      // The API has revoked every refresh token; drop this browser's cookies too, or the still-valid
      // access token would keep the old session alive and bounce /login back to the catalogue.
      await postSession('/api/auth/logout');
    },
    meta: { hasInlineErrors: true },
    onSuccess: () => {
      toast.success('Password changed. Log in with the new one.');
      onSessionChanged('/login');
    },
  });
}

export function useLogout() {
  const onSessionChanged = useSessionChanged();
  return useMutation({
    mutationFn: () => postSession('/api/auth/logout'),
    onSettled: () => onSessionChanged('/books'),
  });
}
