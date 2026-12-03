import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './support/test-app.js';

describe('error responses', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const MISSING_BOOK = '00000000-0000-4000-8000-000000000000';

  it('share one envelope with a request id', async () => {
    const response = await http().get(`/books/${MISSING_BOOK}`).expect(404);
    expect(response.body).toEqual({
      statusCode: 404,
      error: 'Not Found',
      message: expect.any(String),
      requestId: expect.any(String),
    });
  });

  it('use the trace id the logs carry, taken from x-request-id', async () => {
    const traceId = '019ae5a1-1c2b-7d3e-8f40-123456789abc';
    const response = await http().get(`/books/${MISSING_BOOK}`).set('x-request-id', traceId).expect(404);
    expect(response.body.requestId).toBe(traceId);
  });

  it('give validation failures a readable message and list the fields in details', async () => {
    const response = await http().post('/auth/register').send({ name: '', extra: true }).expect(400);
    expect(response.body.message).toBe('Some fields are missing or invalid.');
    expect(response.body.details).toEqual(expect.arrayContaining([expect.stringContaining('name')]));
  });

  it('keep the machine-readable code of a 401', async () => {
    const response = await http().get('/me/books').expect(401);
    expect(response.body).toMatchObject({
      statusCode: 401,
      error: 'Unauthorized',
      errorCode: expect.any(String),
    });
    expect(response.body.requestId).toEqual(expect.any(String));
  });
});
