import { ExchangeRequestMail } from './exchange-request.mail.js';

describe('ExchangeRequestMail', () => {
  const render = (name: string) =>
    new ExchangeRequestMail().render({
      ownerName: 'Olena',
      requester: { name, email: 'taras@example.com' },
      requestedBook: { name: 'Kobzar', author: 'Shevchenko', url: 'http://localhost:3000/books/1' },
      offeredBooks: [{ name: '<b>Dune</b>', author: 'Herbert', url: 'http://localhost:3000/books/2' }],
    });

  it("lists the requester's name, email and books", () => {
    const mail = render('Taras');
    const body = String(mail.html);
    expect(mail.subject).toContain('Taras');
    expect(body).toContain('taras@example.com');
    expect(body).toContain('Herbert');
  });

  it('escapes user input, so a title cannot inject markup', () => {
    const body = String(render('<script>alert(1)</script>').html);
    expect(body).not.toContain('<script>');
    expect(body).toContain('&lt;script&gt;');
    expect(body).toContain('&lt;b&gt;Dune&lt;/b&gt;');
  });
});
