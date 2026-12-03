import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { CredentialsService } from './credentials.service.js';
import { JwtAuth } from './jwt-auth.provider.js';
import { PasswordResetMail, PasswordResetMailer } from './password-reset.mailer.js';
import { PrismaEmailTokenStore } from './prisma-email-token.store.js';
import { PrismaRefreshTokenStore } from './prisma-refresh-token.store.js';
import { PrismaSessionStore } from './prisma-session.store.js';

@Module({
  imports: [UsersModule],
  controllers: [AuthController],
  providers: [
    JwtAuth,
    CredentialsService,
    PrismaRefreshTokenStore,
    PrismaEmailTokenStore,
    PrismaSessionStore,
    PasswordResetMailer,
    PasswordResetMail,
  ],
})
export class AuthModule {}
