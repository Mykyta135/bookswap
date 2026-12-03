import { Injectable, Logger } from '@nestjs/common';
import { InjectDisk, StorageDisk } from '@nestjs/storage';
import { PrismaService } from '../prisma/prisma.service.js';
import { IMAGES_DISK } from './storage.config.js';

const BATCH_SIZE = 100;

/** Images that were uploaded but never saved on a book or profile, or were replaced since. */
@Injectable()
export class OrphanedUploads {
  private readonly logger = new Logger(OrphanedUploads.name);

  constructor(
    @InjectDisk(IMAGES_DISK) private readonly images: StorageDisk,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Deletes the images stored before `cutoff` that nothing links to, and returns how many. The
   * cutoff leaves time between an upload and the save that links it.
   */
  async deleteStoredBefore(cutoff: Date): Promise<number> {
    let deleted = 0;
    let batch: string[] = [];
    for await (const entry of this.images.listAll()) {
      if (entry.lastModified < cutoff) {
        batch.push(entry.key);
      }
      if (batch.length === BATCH_SIZE) {
        deleted += await this.deleteUnlinked(batch);
        batch = [];
      }
    }
    if (batch.length > 0) {
      deleted += await this.deleteUnlinked(batch);
    }
    this.logger.log('Orphaned uploads deleted', { deleted });
    return deleted;
  }

  private async deleteUnlinked(keys: string[]): Promise<number> {
    // Matched by key, not by full URL, so a changed public URL prefix can't make every image look unused.
    const suffixes = keys.map((key) => `/${key}`);
    const [books, users] = await this.prisma.$transaction([
      this.prisma.book.findMany({
        where: { OR: suffixes.map((suffix) => ({ photoUrl: { endsWith: suffix } })) },
        select: { photoUrl: true },
      }),
      this.prisma.user.findMany({
        where: { OR: suffixes.map((suffix) => ({ avatarUrl: { endsWith: suffix } })) },
        select: { avatarUrl: true },
      }),
    ]);
    const linkedUrls = [...books.map((book) => book.photoUrl), ...users.map((user) => user.avatarUrl)];
    const orphans = keys.filter((key) => !linkedUrls.some((url) => url?.endsWith(`/${key}`)));
    if (orphans.length > 0) {
      await this.images.delete(orphans);
    }
    return orphans.length;
  }
}
