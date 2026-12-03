import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  type RefreshTokenRecord,
  type RefreshTokenStore,
} from '@nestjs/authentication';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * Refresh tokens in PostgreSQL, shared by every API instance. Follows the package's store contract:
 * "use once" is one conditional UPDATE, and revocations lock rows in id order so parallel
 * revocations of the same family can't deadlock.
 */
@Injectable()
export class PrismaRefreshTokenStore implements RefreshTokenStore {
  constructor(
    private readonly prisma: PrismaService,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ refreshTokens: this });
  }

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const row = await this.prisma.refreshToken.findUnique({ where: { id } });
    if (!row) {
      return undefined;
    }
    const { revoked: _revoked, usedAt, claims, ...token } = row;
    return {
      ...token,
      usedAt: usedAt ?? undefined,
      claims: (claims as Record<string, unknown> | null) ?? undefined,
    };
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    await this.prisma.refreshToken.create({
      data: { ...record, claims: record.claims as Prisma.InputJsonValue | undefined },
    });
    // Families past their absolute lifetime can go, which keeps the table bounded.
    await this.prisma.$executeRaw`
      DELETE FROM refresh_tokens WHERE id IN (
        SELECT id FROM refresh_tokens WHERE family_expires_at <= ${record.createdAt} ORDER BY id FOR UPDATE
      )`;
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    // Conditional: of two refreshes with the same token, exactly one updates the row.
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id, usedAt: null },
      data: { usedAt: at },
    });
    return count === 1;
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    await this.prisma.$executeRaw`
      UPDATE refresh_tokens SET revoked = true WHERE id IN (
        SELECT id FROM refresh_tokens WHERE family_id = ${familyId} ORDER BY id FOR UPDATE
      )`;
  }

  async isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    const revoked = await this.prisma.refreshToken.findFirst({
      where: { familyId, revoked: true },
      select: { id: true },
    });
    return revoked !== null;
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    await this.prisma.$executeRaw`
      UPDATE refresh_tokens SET revoked = true WHERE id IN (
        SELECT id FROM refresh_tokens WHERE user_id = ${userId} ORDER BY id FOR UPDATE
      )`;
  }
}
