import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { paginate, skipTake, type Paginated } from '../common/pagination.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { normalizeEmail, publicUserSelect, type User } from '../users/user.js';
import type { CreateUserDto, ListUsersQuery, UpdateUserDto } from './admin-users.schemas.js';

const adminUserSelect = {
  ...publicUserSelect,
  _count: { select: { books: true } },
} satisfies Prisma.UserSelect;

type AdminUserRow = Prisma.UserGetPayload<{ select: typeof adminUserSelect }>;
export type AdminUser = User & { booksCount: number };

const toAdminUser = ({ _count, ...user }: AdminUserRow): AdminUser => ({ ...user, booksCount: _count.books });

@Injectable()
export class AdminUsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async findAll({ q, ...page }: ListUsersQuery): Promise<Paginated<AdminUser>> {
    const where: Prisma.UserWhereInput = q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { email: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {};
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        select: adminUserSelect,
        ...skipTake(page),
      }),
      this.prisma.user.count({ where }),
    ]);
    return paginate(rows.map(toAdminUser), total, page);
  }

  async create({ password, email, ...data }: CreateUserDto): Promise<AdminUser> {
    const passwordHash = await this.passwordHasher.hash(password);
    return this.withUniqueEmail(async () =>
      toAdminUser(
        await this.prisma.user.create({
          data: { ...data, email: normalizeEmail(email), passwordHash },
          select: adminUserSelect,
        }),
      ),
    );
  }

  async update(actor: User, id: string, { email, ...data }: UpdateUserDto): Promise<AdminUser> {
    if (data.role === 'USER') {
      if (id === actor.id) {
        throw new ConflictException("You can't remove your own admin role");
      }
      await this.assertNotLastAdmin(id, 'demote');
    }
    return this.withUniqueEmail(async () => {
      const row = await this.prisma.user.update({
        where: { id },
        data: { ...data, ...(email && { email: normalizeEmail(email) }) },
        select: adminUserSelect,
      });
      return toAdminUser(row);
    });
  }

  async remove(actor: User, id: string): Promise<void> {
    if (id === actor.id) {
      throw new ConflictException("You can't delete your own account here");
    }
    await this.assertNotLastAdmin(id, 'delete');
    // Books and exchange requests go with the user (ON DELETE CASCADE).
    const { count } = await this.prisma.user.deleteMany({ where: { id } });
    if (count === 0) {
      notFound();
    }
  }

  private async assertNotLastAdmin(id: string, action: 'demote' | 'delete'): Promise<void> {
    const target = await this.prisma.user.findUnique({ where: { id }, select: { role: true } });
    if (target?.role !== 'ADMIN') {
      return;
    }
    const admins = await this.prisma.user.count({ where: { role: 'ADMIN' } });
    if (admins <= 1) {
      throw new ConflictException(`Can't ${action} the last admin`);
    }
  }

  private async withUniqueEmail<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException('An account with this email already exists');
        }
        if (error.code === 'P2025') {
          notFound();
        }
      }
      throw error;
    }
  }
}

function notFound(): never {
  throw new NotFoundException('User not found');
}
