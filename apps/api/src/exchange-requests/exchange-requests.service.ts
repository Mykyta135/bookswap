import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import { paginate, skipTake, type Paginated, type PaginationQuery } from '../common/pagination.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { User } from '../users/user.js';
import { ExchangeRequestJobs } from './exchange-request.jobs.js';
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
  private readonly logger = new Logger(ExchangeRequestsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly authorizationService: AuthorizationService,
    private readonly jobs: ExchangeRequestJobs,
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

    const request = await this.insert(requester.id, bookId, book.ownerId);
    try {
      await this.jobs.notifyOwner(request.id);
    } catch (error) {
      // The request is saved and visible in the owner's profile; only the email is late.
      // A transactional outbox would close this gap (docs/ARCHITECTURE.md, next steps).
      this.logger.error('Could not queue the exchange request email', { requestId: request.id, error });
    }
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

  private async insert(requesterId: string, bookId: string, ownerId: string) {
    try {
      return await this.prisma.exchangeRequest.create({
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
