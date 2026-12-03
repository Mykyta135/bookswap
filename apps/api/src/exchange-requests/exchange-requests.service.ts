import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import { Outbox } from '@nestjs/outbox';
import { paginate, skipTake, type Paginated, type PaginationQuery } from '../common/pagination.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { User } from '../users/user.js';
import { EXCHANGE_REQUEST_CREATED } from './exchange-request.jobs.js';
import { ExchangeRequestPolicy } from './exchange-request.policy.js';

const incomingRequestSelect = {
  id: true,
  createdAt: true,
  readAt: true,
  book: { select: { id: true, name: true, author: true } },
  requester: { select: { id: true, name: true, email: true } },
} satisfies Prisma.ExchangeRequestSelect;

export type IncomingRequest = Prisma.ExchangeRequestGetPayload<{ select: typeof incomingRequestSelect }>;

@Injectable()
export class ExchangeRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authorizationService: AuthorizationService,
    private readonly outbox: Outbox<Prisma.TransactionClient>,
  ) {}

  async create(requester: User, bookId: string) {
    const book = await this.prisma.book.findUnique({ where: { id: bookId }, select: { ownerId: true } });
    if (!book) {
      throw new NotFoundException('Book not found');
    }
    await this.authorizationService.authorize(ExchangeRequestPolicy, 'create', requester, book);

    const offeredBooks = await this.prisma.book.count({ where: { ownerId: requester.id } });
    if (offeredBooks === 0) {
      throw new UnprocessableEntityException('Add at least one book of your own to offer in exchange');
    }

    // The email message commits with the request or not at all, so a Redis outage only delays it.
    const request = await this.prisma.$transaction(async (tx) => {
      const created = await this.insert(tx, requester.id, bookId, book.ownerId);
      await this.outbox.add(tx, { topic: EXCHANGE_REQUEST_CREATED, payload: { requestId: created.id } });
      return created;
    });
    this.outbox.notify();
    return request;
  }

  async findIncoming(
    ownerId: string,
    page: PaginationQuery,
  ): Promise<Paginated<IncomingRequest> & { unreadCount: number }> {
    const where = { ownerId };
    const [items, total, unreadCount] = await this.prisma.$transaction([
      this.prisma.exchangeRequest.findMany({
        where,
        // Unread first, newest first.
        orderBy: [{ readAt: { sort: 'asc', nulls: 'first' } }, { createdAt: 'desc' }, { id: 'asc' }],
        select: incomingRequestSelect,
        ...skipTake(page),
      }),
      this.prisma.exchangeRequest.count({ where }),
      this.prisma.exchangeRequest.count({ where: { ...where, readAt: null } }),
    ]);
    return { ...paginate(items, total, page), unreadCount };
  }

  async markRead(ownerId: string, id: string): Promise<void> {
    // Scoped by owner: someone else's request is as missing as one that doesn't exist.
    const { count } = await this.prisma.exchangeRequest.updateMany({
      where: { id, ownerId, readAt: null },
      data: { readAt: new Date() },
    });
    if (count === 0) {
      const exists = await this.prisma.exchangeRequest.count({ where: { id, ownerId } });
      if (!exists) {
        throw new NotFoundException('Exchange request not found');
      }
    }
  }

  private async insert(tx: Prisma.TransactionClient, requesterId: string, bookId: string, ownerId: string) {
    try {
      return await tx.exchangeRequest.create({
        data: { requesterId, bookId, ownerId },
        select: { id: true, bookId: true, createdAt: true },
      });
    } catch (error) {
      // The unique (requester, book) index decides, so two fast clicks can't both get through.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('You have already requested this book');
      }
      throw error;
    }
  }
}
