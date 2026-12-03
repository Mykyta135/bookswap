import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { bearer, createTestApp, registerUser } from './support/test-app.js';

describe('profile', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('needs a session', async () => {
    await http().patch('/me').send({ name: 'Nobody' }).expect(401);
  });

  it('updates name, email and avatar, and the change shows on /auth/me', async () => {
    const user = await registerUser(app);
    const email = `renamed-${user.id}@example.com`;

    const updated = await http()
      .patch('/me')
      .set(bearer(user))
      .send({ name: 'Renamed', email: email.toUpperCase(), avatarUrl: 'https://example.com/me.png' })
      .expect(200);
    expect(updated.body).toMatchObject({ name: 'Renamed', email, avatarUrl: 'https://example.com/me.png' });
    expect(updated.body).not.toHaveProperty('passwordHash');

    const me = await http().get('/auth/me').set(bearer(user)).expect(200);
    expect(me.body).toMatchObject({ name: 'Renamed', email });

    await http().patch('/me').set(bearer(user)).send({ avatarUrl: null }).expect(200);
  });

  it('refuses a taken email (409) and fields people may not set themselves (400)', async () => {
    const user = await registerUser(app);
    const other = await registerUser(app);

    await http().patch('/me').set(bearer(user)).send({ email: other.email }).expect(409);
    await http().patch('/me').set(bearer(user)).send({ role: 'ADMIN' }).expect(400);
    await http().patch('/me').set(bearer(user)).send({ avatarUrl: 'javascript:alert(1)' }).expect(400);
  });
});
