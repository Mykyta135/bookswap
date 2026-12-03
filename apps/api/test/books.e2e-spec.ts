import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { bearer, createBook, createTestApp, registerAdmin, registerUser } from './support/test-app.js';

describe('books', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  describe('catalogue', () => {
    it('is public, and shows the owner without their email', async () => {
      const owner = await registerUser(app, 'Owner');
      const book = await createBook(app, owner);

      const response = await http().get(`/books/${book.id}`).expect(200);
      expect(response.body.owner).toEqual({ id: owner.id, name: 'Owner', avatarUrl: null });
      expect(response.body.owner).not.toHaveProperty('email');
    });

    it('searches name and author case-insensitively, sorts alphabetically and paginates', async () => {
      const owner = await registerUser(app);
      const tag = randomUUID().slice(0, 8);
      await createBook(app, owner, { name: `Charlie ${tag}`, author: 'Someone' });
      await createBook(app, owner, { name: `alpha ${tag}`, author: 'Someone' });
      await createBook(app, owner, { name: 'Unrelated', author: `Bravo ${tag.toUpperCase()}` });

      const firstPage = await http().get('/books').query({ q: tag, limit: 2 }).expect(200);
      expect(firstPage.body.meta).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });
      expect(firstPage.body.items.map((book: { name: string }) => book.name)).toEqual([
        `alpha ${tag}`,
        `Charlie ${tag}`,
      ]);

      const descending = await http().get('/books').query({ q: tag, order: 'desc' }).expect(200);
      expect(descending.body.items[0].name).toBe('Unrelated');
    });

    it('caps the page size and validates the id', async () => {
      await http().get('/books').query({ limit: 1000 }).expect(400);
      await http().get('/books/not-a-uuid').expect(400);
      await http().get(`/books/${randomUUID()}`).expect(404);
    });
  });

  describe('my books', () => {
    it('requires sign-in', async () => {
      await http().get('/me/books').expect(401);
      await http().post('/me/books').send({ name: 'X', author: 'Y' }).expect(401);
    });

    it('lists only my own books', async () => {
      const me = await registerUser(app);
      const someoneElse = await registerUser(app);
      const mine = await createBook(app, me);
      await createBook(app, someoneElse);

      const response = await http().get('/me/books').set(bearer(me)).expect(200);
      expect(response.body.items.map((book: { id: string }) => book.id)).toEqual([mine.id]);
    });

    it('rejects a javascript: photo URL', async () => {
      const me = await registerUser(app);
      await http()
        .post('/me/books')
        .set(bearer(me))
        .send({ name: 'X', author: 'Y', photoUrl: 'javascript:alert(1)' })
        .expect(400);
    });

    it("can't edit someone else's book (404, as if it didn't exist)", async () => {
      const owner = await registerUser(app);
      const other = await registerUser(app);
      const book = await createBook(app, owner);

      await http().patch(`/me/books/${book.id}`).set(bearer(other)).send({ name: 'Mine now' }).expect(404);
      await http().patch(`/me/books/${book.id}`).set(bearer(owner)).send({ name: 'Renamed' }).expect(200);
    });
  });

  describe('delete', () => {
    it('lets the owner delete, forbids other users', async () => {
      const owner = await registerUser(app);
      const other = await registerUser(app);
      const book = await createBook(app, owner);

      await http().delete(`/books/${book.id}`).expect(401);
      await http().delete(`/books/${book.id}`).set(bearer(other)).expect(403);
      await http().delete(`/books/${book.id}`).set(bearer(owner)).expect(204);
      await http().get(`/books/${book.id}`).expect(404);
    });

    it("lets an admin delete anyone's book", async () => {
      const owner = await registerUser(app);
      const admin = await registerAdmin(app);
      const book = await createBook(app, owner);

      await http().delete(`/books/${book.id}`).set(bearer(admin)).expect(204);
    });
  });
});
