import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toApiError, toNetworkError } from '@/lib/api/errors';
import type { User } from '@/lib/api/types';
import { safeRedirectPath, type LoginValues, type RegisterValues } from './schemas';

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

export function useLogout() {
  const onSessionChanged = useSessionChanged();
  return useMutation({
    mutationFn: () => postSession('/api/auth/logout'),
    onSettled: () => onSessionChanged('/books'),
  });
}
