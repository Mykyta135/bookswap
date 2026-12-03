'use client';

import { BookOpenIcon, LogOutIcon, ShieldIcon, UserIcon } from 'lucide-react';
import Link from 'next/link';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { UserAvatar } from '@/components/user-avatar';
import type { User } from '@/lib/api/types';
import { useLogout } from '../api';

export function UserMenu({ user, unreadRequests }: { user: User; unreadRequests: number }) {
  const logout = useLogout();
  const hasUnread = unreadRequests > 0;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={hasUnread ? `Account menu, ${unreadRequests} new exchange requests` : 'Account menu'}
        className="relative rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <UserAvatar user={user} className="size-8" />
        {hasUnread && (
          <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-destructive ring-2 ring-background" />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col">
            <span className="truncate font-medium text-foreground">{user.name}</span>
            <span className="truncate text-xs font-normal">{user.email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/me/books" />}>
          <BookOpenIcon /> My books
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/profile" />}>
          <UserIcon /> Profile
          {hasUnread && (
            <Badge className="ml-auto" aria-label={`${unreadRequests} new exchange requests`}>
              {unreadRequests}
            </Badge>
          )}
        </DropdownMenuItem>
        {user.role === 'ADMIN' && (
          <DropdownMenuItem render={<Link href="/admin" />}>
            <ShieldIcon /> Admin
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={logout.isPending} onClick={() => logout.mutate()}>
          <LogOutIcon /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
