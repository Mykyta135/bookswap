import createClient from 'openapi-fetch';
import { ApiError, toApiError } from './errors';
import type { paths } from './schema';

/** Browser client: same typed paths as the API, sent through the BFF, which adds the session token. */
export const api = createClient<paths>({ baseUrl: '/api' });

interface ApiResult<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

/** openapi-fetch returns errors as values; TanStack Query wants them thrown. */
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

/** For endpoints that answer 204 No Content. */
export async function expectNoContent(request: Promise<Omit<ApiResult<unknown>, 'data'>>): Promise<void> {
  const { error, response } = await request;
  if (!response.ok) {
    throw toApiError(response.status, error);
  }
}
