import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import {
  bearer,
  createBook,
  createTestApp,
  registerAdmin,
  registerUser,
  uniqueEmail,
} from './support/test-app.js';

describe('admin users', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('is closed to guests (401) and regular users (403)', async () => {
    const user = await registerUser(app);
    await http().get('/admin/users').expect(401);
    await http().get('/admin/users').set(bearer(user)).expect(403);
    await http().post('/admin/users').set(bearer(user)).send({}).expect(403);
  });

  it('lists users with their book count, searchable by email', async () => {
    const admin = await registerAdmin(app);
    const user = await registerUser(app, 'Counted');
    await createBook(app, user);
    await createBook(app, user);

    const response = await http().get('/admin/users').query({ q: user.email }).set(bearer(admin)).expect(200);
    expect(response.body.items).toHaveLength(1);
    expect(response.body.items[0]).toMatchObject({ id: user.id, name: 'Counted', booksCount: 2 });
    expect(response.body.items[0]).not.toHaveProperty('passwordHash');
  });

  it('creates a user who can then sign in', async () => {
    const admin = await registerAdmin(app);
    const email = uniqueEmail();
    const created = await http()
      .post('/admin/users')
      .set(bearer(admin))
      .send({ name: 'New Admin', email, password: 'correct horse battery', role: 'ADMIN' })
      .expect(201);
    expect(created.body).toMatchObject({ email, role: 'ADMIN', booksCount: 0 });

    await http().post('/auth/login').send({ email, password: 'correct horse battery' }).expect(200);
    await http()
      .post('/admin/users')
      .set(bearer(admin))
      .send({ name: 'Copy', email, password: 'correct horse battery' })
      .expect(409);
  });

  it('updates a user, and refuses to let admins demote themselves', async () => {
    const admin = await registerAdmin(app);
    const user = await registerUser(app);

    const updated = await http()
      .patch(`/admin/users/${user.id}`)
      .set(bearer(admin))
      .send({ name: 'Renamed', role: 'ADMIN' })
      .expect(200);
    expect(updated.body).toMatchObject({ name: 'Renamed', role: 'ADMIN' });

    await http().patch(`/admin/users/${admin.id}`).set(bearer(admin)).send({ role: 'USER' }).expect(409);
  });

  it('deletes a user with their books, but not the admin themselves', async () => {
    const admin = await registerAdmin(app);
    const user = await registerUser(app);
    const book = await createBook(app, user);

    await http().delete(`/admin/users/${admin.id}`).set(bearer(admin)).expect(409);
    await http().delete(`/admin/users/${user.id}`).set(bearer(admin)).expect(204);
    await http().get(`/books/${book.id}`).expect(404);
    await http().delete(`/admin/users/${user.id}`).set(bearer(admin)).expect(404);
  });
});
