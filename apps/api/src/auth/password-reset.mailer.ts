import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, PasswordResetHandler, type PasswordResetLink } from '@nestjs/authentication';
import { Mailer, html, type Mailable } from '@nestjs/mail';
import { UsersService } from '../users/users.service.js';

@Injectable()
export class PasswordResetMail implements Mailable<PasswordResetLink> {
  render({ url }: PasswordResetLink) {
    return {
      subject: 'Reset your BookSwap password',
      html: html`
        <p>Someone asked to reset the password of your BookSwap account.</p>
        <p><a href="${url}">Choose a new password</a></p>
        <p>
          The link works once, for 30 minutes. If it wasn’t you, ignore this email: your password stays as it
          is.
        </p>
        <p>— BookSwap</p>
      `,
    };
  }
}

/** The app's side of the package's password reset: it owns the tokens, this owns users and email. */
@Injectable()
export class PasswordResetMailer extends PasswordResetHandler {
  constructor(
    private readonly usersService: UsersService,
    private readonly mailer: Mailer,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler('passwordReset', this);
  }

  // The link goes to the stored address and works only while it and this hash stay the same.
  async findUser(email: string) {
    const found = await this.usersService.findCredentials(email);
    return found && { id: found.user.id, email: found.user.email, passwordHash: found.passwordHash };
  }

  async send(link: PasswordResetLink) {
    await this.mailer.send(PasswordResetMail, { to: link.email, data: link });
  }

  async updatePassword(userId: string, passwordHash: string) {
    await this.usersService.updatePasswordHash(userId, passwordHash);
  }
}
