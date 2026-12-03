import { z } from 'zod';

export const MAX_PAGE_SIZE = 50;

/** `?page=&limit=`: the server caps `limit`, so no request reads a whole table. */
export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(12),
});
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export const paginationMetaSchema = z.object({
  page: z.number().int(),
  limit: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
});

export interface Paginated<T> {
  items: T[];
  meta: z.infer<typeof paginationMetaSchema>;
}

/** Response schema for OpenAPI: `{ items: T[], meta }`. */
export const paginatedSchema = <T extends z.ZodType>(item: T) =>
  z.object({ items: z.array(item), meta: paginationMetaSchema });

export const skipTake = ({ page, limit }: PaginationQuery) => ({ skip: (page - 1) * limit, take: limit });

export function paginate<T>(items: T[], total: number, { page, limit }: PaginationQuery): Paginated<T> {
  return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}
