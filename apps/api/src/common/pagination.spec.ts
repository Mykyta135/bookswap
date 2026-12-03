import { paginate, paginationQuerySchema, skipTake } from './pagination.js';

describe('pagination', () => {
  it('defaults to page 1 of 12 and coerces query strings', () => {
    expect(paginationQuerySchema.parse({})).toEqual({ page: 1, limit: 12 });
    expect(paginationQuerySchema.parse({ page: '3', limit: '20' })).toEqual({ page: 3, limit: 20 });
  });

  it('refuses a page size above the server maximum', () => {
    expect(paginationQuerySchema.safeParse({ limit: '51' }).success).toBe(false);
  });

  it('turns a page into skip/take', () => {
    expect(skipTake({ page: 3, limit: 12 })).toEqual({ skip: 24, take: 12 });
  });

  it('rounds total pages up, and gives 0 pages for an empty result', () => {
    expect(paginate(['a'], 25, { page: 1, limit: 12 }).meta.totalPages).toBe(3);
    expect(paginate([], 0, { page: 1, limit: 12 }).meta.totalPages).toBe(0);
  });
});
