import type { INestApplication } from '@nestjs/common';
import { AuthenticationStorage } from '@nestjs/authentication';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import { PrismaEmailTokenStore } from '../src/auth/prisma-email-token.store.js';
import { PrismaSessionStore } from '../src/auth/prisma-session.store.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createTestApp } from './support/test-app.js';

/** A small cap, so the suite can check the table stays bounded. */
class CappedEmailTokenStore extends PrismaEmailTokenStore {
  protected override readonly maxPending = 3;
}

// The package's own rules for a store, races included, on the real PostgreSQL pool.
describe('Prisma authentication stores', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  // Fresh tables and a registry of their own per case, as the suite asks.
  async function emptyStores() {
    await prisma.$executeRaw`TRUNCATE email_tokens, sessions`;
    const storage = new AuthenticationStorage();
    return {
      emailTokens: new CappedEmailTokenStore(prisma, storage),
      sessions: new PrismaSessionStore(prisma, storage),
    };
  }

  const cases = authenticationStoreContract(emptyStores, {
    contracts: ['emailTokens', 'sessions'],
    concurrent: true,
    maxPending: 3,
  });
  for (const testCase of cases) {
    it(testCase.name, () => testCase.run());
  }
});
