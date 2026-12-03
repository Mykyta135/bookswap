import type { User } from '../users/user.js';

// Tells @nestjs/authentication what a user is, so `@CurrentUser('id')` only accepts keys of `User`.
declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: User;
  }
}
