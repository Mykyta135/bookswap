import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { InMemoryMailTransport, MailTransport } from '@nestjs/mail';
import { InMemoryDisk, STORAGE_MODULE_OPTIONS, type StorageModuleOptions } from '@nestjs/storage';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { IMAGES_DISK } from '../../src/uploads/storage.config.js';

export const TEST_IMAGES_URL = 'http://images.test/images';

/**
 * The real application (guards, pipes, Postgres, Redis queue), as main.ts builds it, minus the HTTP
 * listener. Mail goes to an in-memory transport the tests can read.
 */
export async function createTestApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(MailTransport)
    .useValue(new InMemoryMailTransport())
    // CI has no S3: uploads go to memory, with the same public-URL shape as the real bucket.
    .overrideProvider(STORAGE_MODULE_OPTIONS)
    .useValue({
      default: IMAGES_DISK,
      disks: { [IMAGES_DISK]: new InMemoryDisk({ publicUrl: TEST_IMAGES_URL }) },
    } satisfies StorageModuleOptions)
    .compile();
  const app = moduleRef.createNestApplication({ logger: false });
  await app.init();
  return app;
}

export const sentMails = (app: INestApplication) => app.get<InMemoryMailTransport>(MailTransport);

/** Polls until `check` returns a value: the queue worker sends asynchronously. */
export async function eventually<T>(check: () => T | undefined, timeoutMs = 5_000): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = check();
    if (value !== undefined) {
      return value;
    }
    if (Date.now() > deadline) {
      throw new Error(`Condition not met within ${timeoutMs} ms`);
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

export const uniqueEmail = (prefix = 'user') => `${prefix}-${randomUUID()}@example.com`;

export interface SignedInUser {
  id: string;
  email: string;
  accessToken: string;
  refreshToken: string;
}

export async function registerUser(app: INestApplication, name = 'Test User'): Promise<SignedInUser> {
  const email = uniqueEmail();
  const response = await request(app.getHttpServer())
    .post('/auth/register')
    .send({ name, email, password: 'correct horse battery' })
    .expect(201);
  const body = response.body as { user: { id: string }; accessToken: string; refreshToken: string };
  return { id: body.user.id, email, accessToken: body.accessToken, refreshToken: body.refreshToken };
}

export const bearer = (user: SignedInUser) => ({ Authorization: `Bearer ${user.accessToken}` });

/** There is no public way to become an admin, by design: tests set the role in the database. */
export async function registerAdmin(app: INestApplication): Promise<SignedInUser> {
  const admin = await registerUser(app, 'Admin');
  await app.get(PrismaService).user.update({ where: { id: admin.id }, data: { role: 'ADMIN' } });
  return admin;
}

export interface CreatedBook {
  id: string;
  name: string;
  author: string;
}

export async function createBook(
  app: INestApplication,
  owner: SignedInUser,
  book: { name: string; author: string } = { name: `Book ${randomUUID()}`, author: 'Test Author' },
): Promise<CreatedBook> {
  const response = await request(app.getHttpServer())
    .post('/me/books')
    .set(bearer(owner))
    .send(book)
    .expect(201);
  return response.body as CreatedBook;
}
