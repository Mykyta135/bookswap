import type { ConfigService } from '@nestjs/config';
import { SmtpTransport, type MailModuleOptions } from '@nestjs/mail';
import type { Env } from '../config/env.schema.js';

export function createMailOptions(config: ConfigService<Env, true>): MailModuleOptions {
  return {
    transport: new SmtpTransport({
      url: config.get('SMTP_URL', { infer: true }),
      startTls: config.get('SMTP_STARTTLS', { infer: true }),
      pool: true,
    }),
    from: config.get('MAIL_FROM', { infer: true }),
  };
}
