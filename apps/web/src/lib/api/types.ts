import type { paths } from './schema';

type JsonBody<Operation> = Operation extends {
  responses: { 200: { content: { 'application/json': infer Body } } };
}
  ? Body
  : Operation extends { responses: { 201: { content: { 'application/json': infer Body } } } }
    ? Body
    : never;

export type User = JsonBody<paths['/auth/me']['get']>;
export type Role = User['role'];
export type Book = JsonBody<paths['/books/{id}']['get']>;
export type BookPage = JsonBody<paths['/books']['get']>;
export type OwnBook = JsonBody<paths['/me/books']['post']>;
export type AdminUser = JsonBody<paths['/admin/users']['post']>;
export type AdminUserPage = JsonBody<paths['/admin/users']['get']>;
export type IncomingRequest = JsonBody<paths['/me/exchange-requests/incoming']['get']>['items'][number];
export type PaginationMeta = BookPage['meta'];
