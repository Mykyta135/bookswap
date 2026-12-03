import { Policy } from '@nestjs/authorization';
import type { User } from '../users/user.js';

@Policy()
export class AdminPolicy {
  manageUsers(user: User | null) {
    return user?.role === 'ADMIN';
  }
}
