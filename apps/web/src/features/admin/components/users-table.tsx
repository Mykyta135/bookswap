'use client';

import { EllipsisVerticalIcon, PencilIcon, PlusIcon, SearchIcon, Trash2Icon, UsersIcon } from 'lucide-react';
import { createSerializer, debounce, parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { PaginationNav } from '@/components/pagination-nav';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { UserAvatar } from '@/components/user-avatar';
import type { AdminUser } from '@/lib/api/types';
import { formatDate, pluralize } from '@/lib/format';
import { useAdminUsers } from '../api';
import { DeleteUserDialog } from './delete-user-dialog';
import { UserFormDialog } from './user-form-dialog';

const searchParams = { q: parseAsString.withDefault(''), page: parseAsInteger.withDefault(1) };
const serializeSearch = createSerializer(searchParams);

type Dialog =
  { kind: 'create' } | { kind: 'edit'; user: AdminUser } | { kind: 'delete'; user: AdminUser } | null;

export function UsersTable({ currentUserId }: { currentUserId: string }) {
  const [search, setSearch] = useQueryStates(searchParams);
  const { data, isPending, isError, isPlaceholderData, refetch } = useAdminUsers(search);
  const [dialog, setDialog] = useState<Dialog>(null);
  const closeDialog = (open: boolean) => !open && setDialog(null);

  return (
    <>
      <PageHeader
        title="Users"
        description={data ? pluralize(data.meta.total, 'account') : 'Everyone who can sign in'}
        actions={
          <Button size="lg" onClick={() => setDialog({ kind: 'create' })}>
            <PlusIcon aria-hidden /> Add user
          </Button>
        }
      />

      <div className="relative max-w-sm">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={search.q}
          onChange={(event) =>
            void setSearch(
              { q: event.target.value || null, page: null },
              { limitUrlUpdates: event.target.value ? debounce(300) : undefined },
            )
          }
          placeholder="Search by name or email"
          aria-label="Search users by name or email"
          className="h-10 pl-9"
        />
      </div>

      {isError ? (
        <EmptyState
          icon={UsersIcon}
          title="Couldn’t load users"
          action={
            <Button variant="outline" onClick={() => refetch()}>
              Try again
            </Button>
          }
        />
      ) : data?.items.length === 0 ? (
        <EmptyState icon={UsersIcon} title={`No users match “${search.q}”`} />
      ) : (
        <div
          className="overflow-x-auto rounded-xl border bg-card transition-opacity aria-busy:opacity-60"
          aria-busy={isPlaceholderData}
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Name</TableHead>
                <TableHead>Role</TableHead>
                {/* Hidden on phones so the actions menu fits without sideways scrolling. */}
                <TableHead className="hidden text-right sm:table-cell">Books</TableHead>
                <TableHead className="hidden sm:table-cell">Joined</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending
                ? Array.from({ length: 5 }, (_, index) => (
                    <TableRow key={index}>
                      <TableCell colSpan={5} className="pl-4">
                        <Skeleton className="h-9 w-full" />
                      </TableCell>
                    </TableRow>
                  ))
                : data.items.map((user) => {
                    const isSelf = user.id === currentUserId;
                    return (
                      <TableRow key={user.id}>
                        <TableCell className="pl-4">
                          <div className="flex items-center gap-3">
                            <UserAvatar user={user} className="size-8" />
                            <div className="min-w-0">
                              <p className="truncate font-medium">
                                {user.name}
                                {isSelf && <span className="font-normal text-muted-foreground"> (you)</span>}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={user.role === 'ADMIN' ? 'default' : 'secondary'}>
                            {user.role === 'ADMIN' ? 'Admin' : 'User'}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden text-right tabular-nums sm:table-cell">
                          {user.booksCount}
                        </TableCell>
                        <TableCell className="hidden text-muted-foreground sm:table-cell">
                          {formatDate(user.createdAt)}
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={
                                <Button
                                  size="icon-sm"
                                  variant="ghost"
                                  aria-label={`Actions for ${user.name}`}
                                />
                              }
                            >
                              <EllipsisVerticalIcon />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => setDialog({ kind: 'edit', user })}>
                                <PencilIcon /> Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                variant="destructive"
                                disabled={isSelf}
                                onClick={() => setDialog({ kind: 'delete', user })}
                              >
                                <Trash2Icon /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
            </TableBody>
          </Table>
        </div>
      )}

      {data && (
        <PaginationNav
          page={data.meta.page}
          totalPages={data.meta.totalPages}
          hrefFor={(page) => `/admin${serializeSearch({ ...search, page: page === 1 ? null : page })}`}
        />
      )}

      <UserFormDialog
        open={dialog?.kind === 'create' || dialog?.kind === 'edit'}
        user={dialog?.kind === 'edit' ? dialog.user : undefined}
        currentUserId={currentUserId}
        onOpenChange={closeDialog}
      />
      {dialog?.kind === 'delete' && <DeleteUserDialog user={dialog.user} onOpenChange={closeDialog} />}
    </>
  );
}
