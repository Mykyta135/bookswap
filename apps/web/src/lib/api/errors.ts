import { z } from 'zod';

const errorBodySchema = z.object({
  statusCode: z.number(),
  message: z.union([z.string(), z.array(z.string())]),
});

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function toApiError(status: number, body: unknown): ApiError {
  const parsed = errorBodySchema.safeParse(body);
  if (!parsed.success) {
    return new ApiError(status, 'Something went wrong. Please try again.');
  }
  const { message } = parsed.data;
  return new ApiError(status, Array.isArray(message) ? message.join('. ') : message);
}

// `fetch` rejects with a technical TypeError when nothing answers. 503 keeps it retryable.
export const toNetworkError = () =>
  new ApiError(503, 'Can’t reach the server. Check your connection and try again.');

export const isApiError = (error: unknown, status?: number): error is ApiError =>
  error instanceof ApiError && (status === undefined || error.status === status);
