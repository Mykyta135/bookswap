import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import { paginate, skipTake, type Paginated, type PaginationQuery } from '../common/pagination.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { User } from '../users/user.js';
import { BookPolicy } from './book.policy.js';
import type { CreateBookDto, ListBooksQuery, UpdateBookDto } from './books.schemas.js';

/** What a book looks like on the wire: the owner's public profile, never their email. */
export const bookSelect = {
  id: true,
  name: true,
  author: true,
  photoUrl: true,
  createdAt: true,
  owner: { select: { id: true, name: true, avatarUrl: true } },
} satisfies Prisma.BookSelect;

export type Book = Prisma.BookGetPayload<{ select: typeof bookSelect }>;

@Injectable()
export class BooksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authorizationService: AuthorizationService,
  ) {}

  findAll({ q, sort, order, ...page }: ListBooksQuery): Promise<Paginated<Book>> {
    // ILIKE '%q%' on both fields; the pg_trgm GIN indexes keep it fast.
    const where: Prisma.BookWhereInput = q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { author: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {};
    // `id` as tie-breaker: equal names must not swap places between pages.
    return this.findPage(where, [{ [sort]: order }, { id: 'asc' }], page);
  }

  findOwned(ownerId: string, page: PaginationQuery): Promise<Paginated<Book>> {
    return this.findPage({ ownerId }, [{ createdAt: 'desc' }, { id: 'asc' }], page);
  }

  async findOne(id: string): Promise<Book> {
    const book = await this.prisma.book.findUnique({ where: { id }, select: bookSelect });
    return book ?? notFound();
  }

  create(ownerId: string, dto: CreateBookDto): Promise<Book> {
    return this.prisma.book.create({ data: { ...dto, ownerId }, select: bookSelect });
  }

  async update(ownerId: string, id: string, dto: UpdateBookDto): Promise<Book> {
    try {
      // The owner is part of the WHERE: someone else's book is as missing as one that doesn't exist.
      return await this.prisma.book.update({ where: { id, ownerId }, data: dto, select: bookSelect });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        notFound();
      }
      throw error;
    }
  }

  async remove(user: User, id: string): Promise<void> {
    const book = await this.prisma.book.findUnique({ where: { id }, select: { ownerId: true } });
    if (!book) {
      notFound();
    }
    await this.authorizationService.authorize(BookPolicy, 'delete', user, book);
    // deleteMany: a concurrent delete makes this a no-op instead of a 500.
    await this.prisma.book.deleteMany({ where: { id } });
  }

  private async findPage(
    where: Prisma.BookWhereInput,
    orderBy: Prisma.BookOrderByWithRelationInput[],
    page: PaginationQuery,
  ): Promise<Paginated<Book>> {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.book.findMany({ where, orderBy, select: bookSelect, ...skipTake(page) }),
      this.prisma.book.count({ where }),
    ]);
    return paginate(items, total, page);
  }
}

function notFound(): never {
  throw new NotFoundException('Book not found');
}
