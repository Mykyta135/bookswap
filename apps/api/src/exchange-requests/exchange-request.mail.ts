import { Injectable } from '@nestjs/common';
import { html, type Mailable } from '@nestjs/mail';

export interface ExchangeRequestMailData {
  ownerName: string;
  requester: { name: string; email: string };
  requestedBook: { name: string; author: string; url: string };
  offeredBooks: { name: string; author: string; url: string }[];
}

/** To the owner: who wants their book and what they offer for it. Reply-To is the requester. */
@Injectable()
export class ExchangeRequestMail implements Mailable<ExchangeRequestMailData> {
  render({ ownerName, requester, requestedBook, offeredBooks }: ExchangeRequestMailData) {
    return {
      subject: `${requester.name} wants to swap for “${requestedBook.name}”`,
      // `html` escapes every inserted value: names and titles are user input.
      html: html`
        <p>Hi ${ownerName},</p>
        <p>
          <strong>${requester.name}</strong> (<a href="mailto:${requester.email}">${requester.email}</a>)
          would like to exchange for your book <a href="${requestedBook.url}">${requestedBook.name}</a> by
          ${requestedBook.author}.
        </p>
        <p>Books they can offer:</p>
        <ul>
          ${offeredBooks.map((book) => html`<li><a href="${book.url}">${book.name}</a> — ${book.author}</li>`)}
        </ul>
        <p>Reply to this email to arrange the swap with ${requester.name} directly.</p>
        <p>— BookSwap</p>
      `,
    };
  }
}
