import createClient from 'openapi-fetch';
import { ApiError, toApiError, toNetworkError } from './errors';
import type { paths } from './schema';

export const api = createClient<paths>({ baseUrl: '/api' });
api.use({ onError: () => toNetworkError() });

interface ApiResult<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

export async function unwrap<T>(request: Promise<ApiResult<T>>): Promise<T> {
  const { data, error, response } = await request;
  if (!response.ok) {
    throw toApiError(response.status, error);
  }
  if (data === undefined) {
    throw new ApiError(response.status, 'The server sent an empty response.');
  }
  return data;
}

export async function expectNoContent(request: Promise<Omit<ApiResult<unknown>, 'data'>>): Promise<void> {
  const { error, response } = await request;
  if (!response.ok) {
    throw toApiError(response.status, error);
  }
}
