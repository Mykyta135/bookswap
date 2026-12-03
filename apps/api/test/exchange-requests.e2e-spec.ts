import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { getQueueToken } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import request from 'supertest';
import { EMAILS_QUEUE } from '../src/exchange-requests/exchange-request.jobs.js';
import {
  bearer,
  createBook,
  createTestApp,
  eventually,
  registerUser,
  sentMails,
  type SignedInUser,
} from './support/test-app.js';

describe('exchange requests', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const requestExchange = (user: SignedInUser, bookId: string) =>
    http().post(`/books/${bookId}/exchange-requests`).set(bearer(user));

  it("emails the owner the requester's name, email and books, with Reply-To set to the requester", async () => {
    const owner = await registerUser(app, 'Olena');
    const requester = await registerUser(app, 'Taras');
    const wanted = await createBook(app, owner, { name: 'Kobzar', author: 'Shevchenko' });
    await createBook(app, requester, { name: 'Dune', author: 'Frank Herbert' });
    await createBook(app, requester, { name: '<script>alert(1)</script>', author: 'Mallory' });

    await requestExchange(requester, wanted.id).expect(201);

    const mail = await eventually(() => sentMails(app).find({ to: owner.email }));
    expect(mail.subject).toContain('Taras');
    expect(mail.subject).toContain('Kobzar');
    expect(mail.html).toContain(requester.email);
    expect(mail.html).toContain('Dune');
    expect(mail.html).toContain('Frank Herbert');
    expect(mail.html).not.toContain('<script>');
    expect(JSON.stringify(mail.message.replyTo)).toContain(requester.email);
  });

  it('still emails the owner when the queue is down at the moment the request is saved', async () => {
    const owner = await registerUser(app);
    const requester = await registerUser(app);
    const wanted = await createBook(app, owner);
    await createBook(app, requester);
    const queue = app.get<Queue>(getQueueToken(EMAILS_QUEUE));
    const add = vi.spyOn(queue, 'add').mockRejectedValueOnce(new Error('Connection is closed'));

    await requestExchange(requester, wanted.id).expect(201);

    // The outbox retries after about a second, and this time the queue takes the job.
    await eventually(() => sentMails(app).find({ to: owner.email }), 10_000);
    expect(add).toHaveBeenCalledTimes(2);
    add.mockRestore();
  });

  it('refuses a request for your own book (403)', async () => {
    const owner = await registerUser(app);
    const book = await createBook(app, owner);
    await requestExchange(owner, book.id).expect(403);
  });

  it('refuses when you have no books to offer (422)', async () => {
    const owner = await registerUser(app);
    const requester = await registerUser(app);
    const book = await createBook(app, owner);
    await requestExchange(requester, book.id).expect(422);
  });

  it('refuses a second request for the same book (409)', async () => {
    const owner = await registerUser(app);
    const requester = await registerUser(app);
    const book = await createBook(app, owner);
    await createBook(app, requester);

    await requestExchange(requester, book.id).expect(201);
    await requestExchange(requester, book.id).expect(409);
  });

  it('answers 401 for guests and 404 for a missing book', async () => {
    const requester = await registerUser(app);
    await http().post(`/books/${randomUUID()}/exchange-requests`).expect(401);
    await requestExchange(requester, randomUUID()).expect(404);
  });

  it('shows incoming requests to the owner only, and marks them read', async () => {
    const owner = await registerUser(app);
    const requester = await registerUser(app, 'Reader');
    const book = await createBook(app, owner);
    await createBook(app, requester);
    const created = await requestExchange(requester, book.id).expect(201);

    const inbox = await http().get('/me/exchange-requests/incoming').set(bearer(owner)).expect(200);
    expect(inbox.body.items).toHaveLength(1);
    expect(inbox.body.unreadCount).toBe(1);
    expect(inbox.body.items[0]).toMatchObject({
      readAt: null,
      book: { id: book.id },
      requester: { id: requester.id, name: 'Reader', email: requester.email },
    });

    const requesterInbox = await http()
      .get('/me/exchange-requests/incoming')
      .set(bearer(requester))
      .expect(200);
    expect(requesterInbox.body.items).toHaveLength(0);

    await http().patch(`/me/exchange-requests/${created.body.id}/read`).set(bearer(requester)).expect(404);
    await http().patch(`/me/exchange-requests/${created.body.id}/read`).set(bearer(owner)).expect(204);

    const readInbox = await http().get('/me/exchange-requests/incoming').set(bearer(owner)).expect(200);
    expect(readInbox.body.unreadCount).toBe(0);
    expect(readInbox.body.items[0].readAt).not.toBeNull();
  });
});
