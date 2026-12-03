import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { TEST_IMAGES_URL, bearer, createTestApp, registerUser } from './support/test-app.js';

// The smallest valid PNG: signature, IHDR (1×1), IDAT, IEND.
const PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082',
  'hex',
);

describe('image uploads', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('needs a session', async () => {
    await http().post('/uploads/images').attach('file', PNG, 'cover.png').expect(401);
  });

  it('stores an image under a random name and returns a URL a book can use', async () => {
    const user = await registerUser(app);
    const uploaded = await http()
      .post('/uploads/images')
      .set(bearer(user))
      .attach('file', PNG, '../../etc/passwd.png')
      .expect(201);
    expect(uploaded.body.url).toMatch(new RegExp(`^${TEST_IMAGES_URL}/[0-9a-f-]{36}\\.png$`));

    await http()
      .post('/me/books')
      .set(bearer(user))
      .send({ name: 'Uploaded', author: 'Someone', photoUrl: uploaded.body.url })
      .expect(201);
  });

  it('refuses files that are not images, whatever their name says', async () => {
    const user = await registerUser(app);
    await http()
      .post('/uploads/images')
      .set(bearer(user))
      .attach('file', Buffer.from('<svg onload="alert(1)"></svg>'), {
        filename: 'cover.png',
        contentType: 'image/png',
      })
      .expect(415);
    await http()
      .post('/uploads/images')
      .set(bearer(user))
      .attach('file', Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]), 'huge.png')
      .expect(413);

    await http().post('/uploads/images').set(bearer(user)).expect(400);
  });
});
