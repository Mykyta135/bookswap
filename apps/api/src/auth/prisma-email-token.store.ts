import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  type EmailTokenPurpose,
  type EmailTokenRecord,
  type EmailTokenStore,
} from '@nestjs/authentication';
import { Prisma, type EmailTokenPurpose as DbPurpose } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

const TO_DB = {
  'password-reset': 'PASSWORD_RESET',
  'email-verification': 'EMAIL_VERIFICATION',
} as const satisfies Record<EmailTokenPurpose, DbPurpose>;

const FROM_DB = {
  PASSWORD_RESET: 'password-reset',
  EMAIL_VERIFICATION: 'email-verification',
} as const satisfies Record<DbPurpose, EmailTokenPurpose>;

/**
 * Password reset links in PostgreSQL, shared by every API instance. Anyone can ask for a link, so the
 * table stays bounded: each save drops expired links and, past a cap, those that expire first.
 */
@Injectable()
export class PrismaEmailTokenStore implements EmailTokenStore {
  protected readonly maxPending: number = 10_000;

  constructor(
    private readonly prisma: PrismaService,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ emailTokens: this });
  }

  async saveEmailToken({ purpose, fingerprint, ...record }: EmailTokenRecord): Promise<void> {
    await this.prisma.emailToken.create({ data: { ...record, purpose: TO_DB[purpose], fingerprint } });
    await this.prisma.emailToken.deleteMany({ where: { expiresAt: { lte: record.createdAt } } });
    const overflow = (await this.prisma.emailToken.count()) - this.maxPending;
    if (overflow > 0) {
      const oldest = await this.prisma.emailToken.findMany({
        select: { id: true },
        orderBy: { expiresAt: 'asc' },
        take: overflow,
      });
      await this.prisma.emailToken.deleteMany({ where: { id: { in: oldest.map(({ id }) => id) } } });
    }
  }

  async consumeEmailToken(id: string, purpose: EmailTokenPurpose): Promise<EmailTokenRecord | undefined> {
    try {
      // One DELETE … RETURNING: of two requests with the same link, exactly one gets it.
      const {
        purpose: stored,
        fingerprint,
        ...token
      } = await this.prisma.emailToken.delete({
        where: { id, purpose: TO_DB[purpose] },
      });
      return { ...token, purpose: FROM_DB[stored], fingerprint: fingerprint ?? undefined };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        return undefined;
      }
      throw error;
    }
  }

  async deleteUserEmailTokens(userId: string, purpose: EmailTokenPurpose): Promise<void> {
    await this.prisma.emailToken.deleteMany({ where: { userId, purpose: TO_DB[purpose] } });
  }
}
