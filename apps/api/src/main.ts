import { ConsoleLogger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule, ObserveInstrument } from './app.module.js';
import type { Env } from './config/env.schema.js';

const isProduction = process.env.NODE_ENV === 'production';

const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  instrument: ObserveInstrument,
  logger: new ConsoleLogger({
    // One JSON object per line in production (log collectors filter by field); readable text in development.
    json: isProduction,
    // Safety net: these keys are masked at any depth in any logged object.
    redact: ['password', 'passwordHash', 'authorization', 'cookie', 'accessToken', 'refreshToken', 'token'],
  }),
});
// Browsers reach the API through the web app's BFF, so the client IP (for rate limits and logs) is in
// X-Forwarded-For. Trust it only from loopback/private-network hops, so a public client can't spoof it.
app.set('trust proxy', 'loopback, uniquelocal');
app.useSecurityHeaders();
app.enableShutdownHooks();

if (!isProduction) {
  const document = new DocumentBuilder()
    .setTitle('BookSwap API')
    .setDescription('Share books and request exchanges.')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, document));
}

const config = app.get<ConfigService<Env, true>>(ConfigService);
await app.listen(config.get('PORT', { infer: true }));
