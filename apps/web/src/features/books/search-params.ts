import {
  createLoader,
  createSerializer,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
} from 'nuqs/server';

export const BOOK_SORTS = ['name', 'author'] as const;
export const SORT_ORDERS = ['asc', 'desc'] as const;

/** Catalogue state lives in the URL: shareable, survives a reload, and the server renders from it. */
export const bookSearchParams = {
  q: parseAsString.withDefault(''),
  sort: parseAsStringLiteral(BOOK_SORTS).withDefault('name'),
  order: parseAsStringLiteral(SORT_ORDERS).withDefault('asc'),
  page: parseAsInteger.withDefault(1),
};

export const loadBookSearchParams = createLoader(bookSearchParams);
export const serializeBookSearch = createSerializer(bookSearchParams);

/** 24 fills whole rows at 2, 3, 4 and 6 columns. */
export const BOOKS_PAGE_SIZE = 24;
