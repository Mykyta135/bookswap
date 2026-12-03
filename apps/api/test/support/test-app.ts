import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';

/** The real application (guards, pipes, Postgres), as main.ts builds it, minus the HTTP listener. */
export async function createTestApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication({ logger: false });
  await app.init();
  return app;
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
