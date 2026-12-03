import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, eventually, registerUser, sentMails, uniqueEmail } from './support/test-app.js';

describe('password reset', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  async function resetLinkToken(email: string): Promise<string> {
    await http().post('/auth/forgot-password').send({ email }).expect(204);
    const mail = await eventually(() => sentMails(app).find({ to: email }));
    const token = /[?&]token=([^"&]+)/.exec(mail.html ?? '')?.[1];
    if (!token) {
      throw new Error('No reset link in the email');
    }
    return decodeURIComponent(token);
  }

  it('answers an unknown address like a known one and sends nothing', async () => {
    const email = uniqueEmail('nobody');
    await http().post('/auth/forgot-password').send({ email }).expect(204);
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(sentMails(app).find({ to: email })).toBeUndefined();
  });

  it('sets a new password, signs the account out everywhere, and works once', async () => {
    const user = await registerUser(app);
    const token = await resetLinkToken(user.email);

    await http().post('/auth/reset-password').send({ token, password: 'a brand new secret' }).expect(204);

    await http()
      .post('/auth/login')
      .send({ email: user.email, password: 'correct horse battery' })
      .expect(401);
    await http().post('/auth/login').send({ email: user.email, password: 'a brand new secret' }).expect(200);
    // Whoever held the old session is out.
    await http().post('/auth/refresh').send({ refreshToken: user.refreshToken }).expect(401);
    // The link is spent.
    const reused = await http()
      .post('/auth/reset-password')
      .send({ token, password: 'yet another one' })
      .expect(400);
    expect(reused.body.message).toContain('invalid or has expired');
  });

  it('refuses a made-up token and a password under the sign-up rules', async () => {
    await http().post('/auth/reset-password').send({ token: 'made-up', password: 'long enough' }).expect(400);
    await http().post('/auth/reset-password').send({ token: 'made-up', password: 'short' }).expect(400);
  });
});
