import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { bearer, createTestApp, registerUser, uniqueEmail } from './support/test-app.js';

describe('auth', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('registers a user with role USER and never returns the password hash', async () => {
    const email = uniqueEmail();
    const response = await http()
      .post('/auth/register')
      .send({ name: 'Ada', email, password: 'correct horse battery' })
      .expect(201);

    expect(response.body.user).toMatchObject({ email, name: 'Ada', role: 'USER' });
    expect(response.body.user).not.toHaveProperty('passwordHash');
    expect(response.body).toHaveProperty('accessToken');
    expect(response.body).toHaveProperty('refreshToken');
  });

  it('rejects a role in the registration body (no mass assignment)', async () => {
    await http()
      .post('/auth/register')
      .send({ name: 'Mallory', email: uniqueEmail(), password: 'correct horse battery', role: 'ADMIN' })
      .expect(400);
  });

  it('answers 409 for an email that is already registered, whatever its case', async () => {
    const user = await registerUser(app);
    await http()
      .post('/auth/register')
      .send({ name: 'Copy', email: user.email.toUpperCase(), password: 'correct horse battery' })
      .expect(409);
  });

  it('logs in with the right password and answers 401 for a wrong one', async () => {
    const user = await registerUser(app);
    await http().post('/auth/login').send({ email: user.email, password: 'wrong password' }).expect(401);
    await http()
      .post('/auth/login')
      .send({ email: user.email, password: 'correct horse battery' })
      .expect(200);
  });

  it('protects routes by default: 401 without a token, 200 with one', async () => {
    const user = await registerUser(app);
    await http().get('/auth/me').expect(401);
    const response = await http().get('/auth/me').set(bearer(user)).expect(200);
    expect(response.body.id).toBe(user.id);
  });

  it('rotates refresh tokens and revokes the whole family when one is reused', async () => {
    const user = await registerUser(app);
    const rotated = await http().post('/auth/refresh').send({ refreshToken: user.refreshToken }).expect(200);
    const successor = rotated.body.refreshToken as string;

    await http().post('/auth/refresh').send({ refreshToken: user.refreshToken }).expect(401);
    await http().post('/auth/refresh').send({ refreshToken: successor }).expect(401);
  });

  it('logout revokes the refresh token', async () => {
    const user = await registerUser(app);
    await http().post('/auth/logout').send({ refreshToken: user.refreshToken }).expect(204);
    await http().post('/auth/refresh').send({ refreshToken: user.refreshToken }).expect(401);
  });
});
