import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { OnOutboxMessage } from '@nestjs/outbox';
import type { JobsOptions, Queue } from 'bullmq';

export const EMAILS_QUEUE = 'emails';
export const EXCHANGE_REQUEST_JOB = 'exchange-request';
/** Outbox topic, added in the transaction that saves the request. */
export const EXCHANGE_REQUEST_CREATED = 'exchange-request.created';

/** Ids only: the worker reads current data when it runs (a renamed book, a changed address). */
export interface ExchangeRequestJob {
  requestId: string;
}

const jobOptions = {
  // 6 attempts, 5 s apart and doubling: the last one about 5 minutes after the first.
  attempts: 6,
  backoff: { type: 'exponential', delay: 5_000 },
  // Without these, Redis keeps every finished job forever.
  removeOnComplete: { age: 24 * 3600, count: 1_000 },
  removeOnFail: { age: 7 * 24 * 3600 },
} satisfies JobsOptions;

@Injectable()
export class ExchangeRequestJobs {
  constructor(@InjectQueue(EMAILS_QUEUE) private readonly queue: Queue<ExchangeRequestJob>) {}

  /**
   * Moves a committed request from the outbox to the email queue. While Redis is down this throws
   * and the outbox retries. No inbox: the job id already makes a repeated delivery a no-op.
   */
  @OnOutboxMessage(EXCHANGE_REQUEST_CREATED, { consumer: 'exchange-request-email', inbox: false })
  async notifyOwner({ requestId }: ExchangeRequestJob): Promise<void> {
    await this.queue.add(
      EXCHANGE_REQUEST_JOB,
      { requestId },
      { ...jobOptions, jobId: `exchange-request-${requestId}` },
    );
  }
}
