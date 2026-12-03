import { Policy } from '@nestjs/authorization';
import type { User } from '../users/user.js';

@Policy()
export class BookPolicy {
  // Owners delete their books; admins delete anyone's (moderation).
  delete(user: User | null, book: { ownerId: string }) {
    return !!user && (user.role === 'ADMIN' || user.id === book.ownerId);
  }
}
