import {
  createLoader,
  createSerializer,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
} from 'nuqs/server';

export const BOOK_SORTS = ['name', 'author'] as const;
export const SORT_ORDERS = ['asc', 'desc'] as const;

export const bookSearchParams = {
  q: parseAsString.withDefault(''),
  sort: parseAsStringLiteral(BOOK_SORTS).withDefault('name'),
  order: parseAsStringLiteral(SORT_ORDERS).withDefault('asc'),
  page: parseAsInteger.withDefault(1),
};

export const loadBookSearchParams = createLoader(bookSearchParams);
export const serializeBookSearch = createSerializer(bookSearchParams);

export const BOOKS_PAGE_SIZE = 24;
