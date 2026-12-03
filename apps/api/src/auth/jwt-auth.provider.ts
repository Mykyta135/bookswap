import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, JwtBearerProvider, type JwtClaims } from '@nestjs/authentication';
import type { User } from '../users/user.js';
import { UsersService } from '../users/users.service.js';

/** Reads `Authorization: Bearer <jwt>`; the package checks signature, `exp`, `iss` and `aud` before `validate()`. */
@Injectable()
export class JwtAuth extends JwtBearerProvider<User> {
  constructor(
    private readonly usersService: UsersService,
    registry: AuthenticationRegistry,
  ) {
    super({ realm: 'bookswap' });
    registry.registerProvider(this);
  }

  // Loads the user on every request, so a deleted user or a changed role takes effect at once.
  validate({ sub }: JwtClaims): Promise<User | null> | null {
    return sub ? this.usersService.findById(sub) : null;
  }
}
