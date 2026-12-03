import type { INestApplication } from '@nestjs/common';
import { getDiskToken, type StorageDisk } from '@nestjs/storage';
import request from 'supertest';
import { OrphanedUploads } from '../src/uploads/orphaned-uploads.js';
import { IMAGES_DISK } from '../src/uploads/storage.config.js';
import { TEST_IMAGES_URL, bearer, createTestApp, registerUser } from './support/test-app.js';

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

  it('deletes old images that no book or profile links to, and keeps the linked ones', async () => {
    const user = await registerUser(app);
    const upload = async (): Promise<string> => {
      const response = await http()
        .post('/uploads/images')
        .set(bearer(user))
        .attach('file', PNG, 'image.png');
      expect(response.status).toBe(201);
      return response.body.url;
    };
    const [cover, avatar, orphan] = [await upload(), await upload(), await upload()];
    await http()
      .post('/me/books')
      .set(bearer(user))
      .send({ name: 'Linked', author: 'Someone', photoUrl: cover })
      .expect(201);
    await http().patch('/me').set(bearer(user)).send({ avatarUrl: avatar }).expect(200);
    const images = app.get<StorageDisk>(getDiskToken(IMAGES_DISK));
    const keyOf = (url: string) => url.slice(TEST_IMAGES_URL.length + 1);

    // Nothing is old enough yet: a fresh upload may still be on its way to a save.
    await app.get(OrphanedUploads).deleteStoredBefore(new Date(Date.now() - 60_000));
    expect(await images.exists(keyOf(orphan))).toBe(true);

    await app.get(OrphanedUploads).deleteStoredBefore(new Date(Date.now() + 1_000));
    expect(await images.exists(keyOf(orphan))).toBe(false);
    expect(await images.exists(keyOf(cover))).toBe(true);
    expect(await images.exists(keyOf(avatar))).toBe(true);
  });
});
