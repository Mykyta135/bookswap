import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UpdateProfileDto } from './user.schemas.js';
import { normalizeEmail, publicUserSelect, type User } from './user.js';

export interface NewUser {
  email: string;
  name: string;
  passwordHash: string;
}

/** The only class that reads password hashes; everything it returns is a `User` without one. */
@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /** The new user, or `null` when the email is taken (decided by the unique index, so two sign-ups can't race). */
  async create({ email, name, passwordHash }: NewUser): Promise<User | null> {
    try {
      return await this.prisma.user.create({
        data: { email: normalizeEmail(email), name, passwordHash },
        select: publicUserSelect,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return null;
      }
      throw error;
    }
  }

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id }, select: publicUserSelect });
  }

  /** For password sign-in only. */
  async findCredentials(email: string): Promise<{ user: User; passwordHash: string } | null> {
    const row = await this.prisma.user.findUnique({
      where: { email: normalizeEmail(email) },
      select: { ...publicUserSelect, passwordHash: true },
    });
    if (!row) {
      return null;
    }
    const { passwordHash, ...user } = row;
    return { user, passwordHash };
  }

  async updateProfile(id: string, { email, ...data }: UpdateProfileDto): Promise<User> {
    try {
      return await this.prisma.user.update({
        where: { id },
        data: { ...data, ...(email && { email: normalizeEmail(email) }) },
        select: publicUserSelect,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('An account with this email already exists');
      }
      throw error;
    }
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({ where: { id }, data: { passwordHash } });
  }
}
