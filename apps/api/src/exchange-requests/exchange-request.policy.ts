import { Policy } from '@nestjs/authorization';
import type { User } from '../users/user.js';

@Policy()
export class ExchangeRequestPolicy {
  // Asking to swap for your own book makes no sense.
  create(user: User | null, book: { ownerId: string }) {
    return !!user && user.id !== book.ownerId;
  }
}
