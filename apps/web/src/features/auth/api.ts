import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toApiError } from '@/lib/api/errors';
import type { User } from '@/lib/api/types';
import type { LoginValues, RegisterValues } from './schemas';

// Sign-in routes belong to the BFF (they set cookies), so they are not in the generated API client.
async function postSession(path: string, body?: unknown): Promise<Response> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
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

/** After the cookies change, server components must render again for the new session. */
function useSessionChanged() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return (destination: string) => {
    queryClient.clear();
    router.replace(destination);
    router.refresh();
  };
}

export function useLogin(redirectTo: string) {
  const onSessionChanged = useSessionChanged();
  return useMutation({
    mutationFn: (values: LoginValues) => signIn('/api/auth/login', values),
    meta: { hasInlineErrors: true },
    onSuccess: () => onSessionChanged(redirectTo),
  });
}

export function useRegister(redirectTo: string) {
  const onSessionChanged = useSessionChanged();
  return useMutation({
    mutationFn: (values: RegisterValues) => signIn('/api/auth/register', values),
    meta: { hasInlineErrors: true },
    onSuccess: () => onSessionChanged(redirectTo),
  });
}

export function useLogout() {
  const onSessionChanged = useSessionChanged();
  return useMutation({
    mutationFn: () => postSession('/api/auth/logout'),
    onSettled: () => onSessionChanged('/books'),
  });
}
