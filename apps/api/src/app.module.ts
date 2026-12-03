import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MailModule } from '@nestjs/mail';
import { OutboxModule, OutboxStorage } from '@nestjs/outbox';
import { fromPrisma, PostgresOutboxStore } from '@nestjs/outbox/postgres';
import { StorageModule } from '@nestjs/storage';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { createObserveModule } from '@nestjs/observe';
import { ThrottlerGuard, ThrottlerModule, minutes, normalizeIp } from '@nestjs/throttler';
import { AdminModule } from './admin/admin.module.js';
import { accountEmail } from './auth/account-email.js';
import { AuthModule } from './auth/auth.module.js';
import { BooksModule } from './books/books.module.js';
import { ApiExceptionFilter } from './common/api-exception.filter.js';
import { envSchema, type Env } from './config/env.schema.js';
import { ExchangeRequestsModule } from './exchange-requests/exchange-requests.module.js';
import { HealthModule } from './health/health.module.js';
import { createMailOptions } from './mail/mail.config.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { PrismaService } from './prisma/prisma.service.js';
import { createStorageOptions } from './uploads/storage.config.js';
import { UploadsModule } from './uploads/uploads.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    // First, so it shuts down last and still reports what the other modules did.
    // Sends nothing until OBSERVE_APP_KEY / OBSERVE_APP_SECRET are set (`npx @nestjs/observe link`).
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? '',
      appSecret: process.env.OBSERVE_APP_SECRET ?? '',
      serviceId: 'bookswap-api',
    }),
    ConfigModule.forRoot({ isGlobal: true, validationSchema: envSchema }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        // The e2e suite signs up dozens of users from one IP within seconds.
        skipIf: () => config.get('NODE_ENV', { infer: true }) === 'test',
        errorMessage: 'Too many attempts. Wait a few minutes and try again.',
        throttlers: [
          // Per IP address, on every route.
          { name: 'default', ttl: minutes(1), limit: 100 },
          // Per email + IP, wherever the body names an account: stops password guessing on one account
          // without locking out everyone behind the same office IP.
          {
            name: 'account',
            ttl: minutes(15),
            limit: 5,
            skipIf: (context) => !accountEmail(context.switchToHttp().getRequest()),
            getTracker: (request) => `${accountEmail(request)}|${normalizeIp(request.ip)}`,
          },
        ],
      }),
    }),
    // Authentication before authorization: its guard sets request.user, which policies read.
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        accessToken: {
          key: config.get('JWT_SECRET', { infer: true }),
          issuer: 'bookswap-api',
          audience: 'bookswap-web',
          ttl: '15m',
        },
        refreshToken: { ttl: '30d', absoluteTtl: '90d' },
        passwordReset: { url: `${config.get('WEB_URL', { infer: true })}/reset-password`, ttl: '30m' },
      }),
    }),
    // Deny by default: a route without @Can(), @Can.Anyone() or @Public() is closed.
    AuthorizationModule.forRoot(),
    MailModule.forRootAsync({ inject: [ConfigService], useFactory: createMailOptions }),
    StorageModule.forRootAsync({ inject: [ConfigService], useFactory: createStorageOptions }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        connection: { url: config.get('REDIS_URL', { infer: true }) },
      }),
    }),
    // Default retries (20 attempts, 30 to 60 minutes in all) outlast a Redis restart.
    OutboxModule.forRoot(),
    PrismaModule,
    HealthModule,
    AuthModule,
    BooksModule,
    ExchangeRequestsModule,
    AdminModule,
    UploadsModule,
  ],
  providers: [
    {
      // Outbox messages commit with our rows, in the nest_outbox schema (created by a Prisma migration).
      provide: PostgresOutboxStore,
      inject: [PrismaService, OutboxStorage],
      useFactory: (prisma: PrismaService, storage: OutboxStorage) =>
        new PostgresOutboxStore({ executor: fromPrisma(prisma) }, storage),
    },
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
