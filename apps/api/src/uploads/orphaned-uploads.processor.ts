import type { OnApplicationBootstrap } from '@nestjs/common';
import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import { OrphanedUploads } from './orphaned-uploads.js';

export const MAINTENANCE_QUEUE = 'maintenance';
const CLEANUP_JOB = 'delete-orphaned-uploads';
const EVERY_SIX_HOURS = 6 * 3600 * 1000;
/** An upload younger than this may still be on its way to a book or profile form's save. */
const GRACE_MS = 24 * 3600 * 1000;

@Processor(MAINTENANCE_QUEUE)
export class OrphanedUploadsProcessor extends WorkerHost implements OnApplicationBootstrap {
  constructor(
    @InjectQueue(MAINTENANCE_QUEUE) private readonly queue: Queue,
    private readonly orphanedUploads: OrphanedUploads,
  ) {
    super();
  }

  async onApplicationBootstrap(): Promise<void> {
    // A job scheduler in Redis rather than a timer per process: one run per period, however many
    // instances are up.
    await this.queue.upsertJobScheduler(
      CLEANUP_JOB,
      { every: EVERY_SIX_HOURS },
      { name: CLEANUP_JOB, opts: { removeOnComplete: { count: 10 }, removeOnFail: { count: 50 } } },
    );
  }

  async process(): Promise<number> {
    return this.orphanedUploads.deleteStoredBefore(new Date(Date.now() - GRACE_MS));
  }
}
