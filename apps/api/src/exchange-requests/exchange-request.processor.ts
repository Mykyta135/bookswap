import { ConfigService } from '@nestjs/config';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { MailError, Mailer } from '@nestjs/mail';
import { UnrecoverableError, type Job } from 'bullmq';
import type { Env } from '../config/env.schema.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EMAILS_QUEUE, EXCHANGE_REQUEST_JOB, type ExchangeRequestJob } from './exchange-request.jobs.js';
import { ExchangeRequestMail } from './exchange-request.mail.js';

/** Enough to choose from without turning the email into a catalogue. */
const MAX_OFFERED_BOOKS = 50;

@Processor(EMAILS_QUEUE, { concurrency: 5 })
export class ExchangeRequestProcessor extends WorkerHost {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: Mailer,
    private readonly config: ConfigService<Env, true>,
  ) {
    super();
  }

  async process(job: Job<ExchangeRequestJob>): Promise<string> {
    if (job.name !== EXCHANGE_REQUEST_JOB) {
      throw new UnrecoverableError(`Unknown job ${job.name}`);
    }
    try {
      return await this.sendExchangeRequest(job.data);
    } catch (error) {
      // A refused address won't be accepted on the next attempt either: fail now, don't retry.
      if (error instanceof MailError && error.permanent) {
        throw new UnrecoverableError(error.message);
      }
      throw error;
    }
  }

  private async sendExchangeRequest({ requestId }: ExchangeRequestJob): Promise<string> {
    const request = await this.prisma.exchangeRequest.findUnique({
      where: { id: requestId },
      select: {
        book: { select: { id: true, name: true, author: true } },
        owner: { select: { name: true, email: true } },
        requester: {
          select: {
            name: true,
            email: true,
            books: {
              select: { id: true, name: true, author: true },
              orderBy: { name: 'asc' },
              take: MAX_OFFERED_BOOKS,
            },
          },
        },
      },
    });
    if (!request) {
      return 'request deleted';
    }

    const bookUrl = (id: string) => `${this.config.get('WEB_URL', { infer: true })}/books/${id}`;
    const { book, owner, requester } = request;
    await this.mailer.send(ExchangeRequestMail, {
      to: { name: owner.name, address: owner.email },
      replyTo: { name: requester.name, address: requester.email },
      data: {
        ownerName: owner.name,
        requester: { name: requester.name, email: requester.email },
        requestedBook: { ...book, url: bookUrl(book.id) },
        offeredBooks: requester.books.map((offered) => ({ ...offered, url: bookUrl(offered.id) })),
      },
      // BullMQ retries the job; retrying inside the mailer as well would multiply attempts.
      retry: false,
      // A retried job keeps the same Message-ID.
      idempotencyKey: `exchange-request-${requestId}`,
      signal: AbortSignal.timeout(60_000),
    });
    return 'sent';
  }
}
