import { ConflictException, Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import type { User } from '../users/user.js';
import { UsersService } from '../users/users.service.js';
import type { RegisterDto } from './auth.schemas.js';

@Injectable()
export class CredentialsService {
  constructor(
    private readonly usersService: UsersService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async register({ name, email, password }: RegisterDto): Promise<User> {
    const passwordHash = await this.passwordHasher.hash(password);
    const user = await this.usersService.create({ name, email, passwordHash });
    if (!user) {
      throw new ConflictException('An account with this email already exists');
    }
    return user;
  }

  /** The user, or `null` when the email or the password is wrong. */
  async verify(email: string, password: string): Promise<User | null> {
    const found = await this.usersService.findCredentials(email);
    // With no account, verify() still checks a dummy hash, so the response time
    // doesn't reveal which emails are registered.
    const isValid = await this.passwordHasher.verify(password, found?.passwordHash);
    if (!isValid || !found) {
      return null;
    }
    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      await this.usersService.updatePasswordHash(found.user.id, await this.passwordHasher.hash(password));
    }
    return found.user;
  }
}
