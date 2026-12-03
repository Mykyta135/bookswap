'use client';

import { LoaderCircleIcon, SearchIcon } from 'lucide-react';
import { debounce, useQueryStates } from 'nuqs';
import { useEffect, useRef, useTransition } from 'react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { bookSearchParams } from '../search-params';

const SORT_OPTIONS = [
  { value: 'name:asc', label: 'Title A–Z', sort: 'name', order: 'asc' },
  { value: 'name:desc', label: 'Title Z–A', sort: 'name', order: 'desc' },
  { value: 'author:asc', label: 'Author A–Z', sort: 'author', order: 'asc' },
  { value: 'author:desc', label: 'Author Z–A', sort: 'author', order: 'desc' },
] as const;

type SortOption = (typeof SORT_OPTIONS)[number];

export function BookSearchToolbar() {
  const [isPending, startTransition] = useTransition();
  // shallow: false re-renders the server component with the new URL; the old results stay on screen
  // (with a spinner in the field) until the new ones arrive.
  const [{ q, sort, order }, setSearch] = useQueryStates(bookSearchParams, {
    shallow: false,
    startTransition,
  });
  const inputRef = useRef<HTMLInputElement>(null);

  // `/` jumps to search, as on most catalogue sites.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      const isTyping =
        target instanceof HTMLElement &&
        (target.isContentEditable || ['INPUT', 'TEXTAREA'].includes(target.tagName));
      if (event.key === '/' && !isTyping) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const selectedSort = SORT_OPTIONS.find((option) => option.value === `${sort}:${order}`) ?? SORT_OPTIONS[0];

  const onSortChange = (value: SortOption['value'] | null) => {
    const option = SORT_OPTIONS.find((candidate) => candidate.value === value);
    if (option) {
      void setSearch({ sort: option.sort, order: option.order, page: null });
    }
  };

  return (
    // data-pending lets the results below dim while the new ones load (see app/books/page.tsx).
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center" data-pending={isPending || undefined}>
      <div className="relative flex-1">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={inputRef}
          type="search"
          value={q}
          onChange={(event) =>
            void setSearch(
              { q: event.target.value || null, page: null },
              // Typing waits for a pause; clearing the field applies at once.
              { limitUrlUpdates: event.target.value ? debounce(300) : undefined },
            )
          }
          placeholder="Search by title or author"
          aria-label="Search by title or author"
          className="h-10 pr-9 pl-9"
        />
        {isPending ? (
          <LoaderCircleIcon
            className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
            aria-label="Loading"
          />
        ) : (
          <kbd className="absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border px-1.5 text-xs text-muted-foreground sm:block">
            /
          </kbd>
        )}
      </div>
      <Select items={SORT_OPTIONS} value={selectedSort.value} onValueChange={onSortChange}>
        <SelectTrigger className="h-10 w-full sm:w-44" aria-label="Sort books">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SORT_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
