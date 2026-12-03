import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('');

export function UserAvatar({
  user,
  className,
}: {
  user: { name: string; avatarUrl: string | null };
  className?: string;
}) {
  return (
    <Avatar className={className}>
      {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
      <AvatarFallback className="bg-secondary text-xs font-medium text-secondary-foreground">
        {initials(user.name)}
      </AvatarFallback>
    </Avatar>
  );
}
