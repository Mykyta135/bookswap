import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  type MfaState,
  type SessionRecord,
  type SessionStore,
} from '@nestjs/authentication';
import type { Prisma, Session } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Copies a plain value into what a JSON column accepts, dropping what JSON can't hold. */
function toJson(value: unknown): Prisma.InputJsonValue | undefined {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => toJson(item) ?? null);
  }
  if (isRecord(value)) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, toJson(item) ?? null]));
  }
  return undefined;
}

const toMfa = (value: Prisma.JsonValue): MfaState | undefined =>
  value === 'pending' || value === 'verified' ? value : undefined;

const toRecord = ({ mfa, metadata, ...session }: Session): SessionRecord => ({
  ...session,
  mfa: mfa === null ? undefined : toMfa(mfa),
  metadata: isRecord(metadata) ? metadata : undefined,
});

/**
 * Sessions in PostgreSQL. The app signs in with tokens, so nothing creates sessions today; the package
 * still needs the store to end every sign-in of a user whose password was reset.
 */
@Injectable()
export class PrismaSessionStore implements SessionStore {
  constructor(
    private readonly prisma: PrismaService,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ sessions: this });
  }

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const row = await this.prisma.session.findUnique({ where: { id } });
    return row ? toRecord(row) : undefined;
  }

  async createSession({
    mfa,
    metadata,
    id,
    userId,
    createdAt,
    expiresAt,
    lastActiveAt,
  }: SessionRecord): Promise<void> {
    await this.prisma.session.create({
      data: { id, userId, createdAt, expiresAt, lastActiveAt, mfa: toJson(mfa), metadata: toJson(metadata) },
    });
  }

  async touchSession(id: string, lastActiveAt: Date): Promise<void> {
    // Conditional and forward-only: a late write can neither revive a deleted session nor move it back.
    await this.prisma.session.updateMany({
      where: { id, lastActiveAt: { lt: lastActiveAt } },
      data: { lastActiveAt },
    });
  }

  async deleteSession(id: string): Promise<boolean> {
    const { count } = await this.prisma.session.deleteMany({ where: { id } });
    return count > 0;
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    const rows = await this.prisma.session.findMany({ where: { userId } });
    return rows.map(toRecord);
  }

  async deleteUserSessions(userId: string): Promise<void> {
    await this.prisma.session.deleteMany({ where: { userId } });
  }
}
