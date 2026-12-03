import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { EMAILS_QUEUE, ExchangeRequestJobs } from './exchange-request.jobs.js';
import { ExchangeRequestMail } from './exchange-request.mail.js';
import { ExchangeRequestPolicy } from './exchange-request.policy.js';
import { ExchangeRequestProcessor } from './exchange-request.processor.js';
import { ExchangeRequestsController } from './exchange-requests.controller.js';
import { ExchangeRequestsService } from './exchange-requests.service.js';

@Module({
  imports: [BullModule.registerQueue({ name: EMAILS_QUEUE })],
  controllers: [ExchangeRequestsController],
  providers: [
    ExchangeRequestsService,
    ExchangeRequestPolicy,
    ExchangeRequestJobs,
    ExchangeRequestMail,
    ExchangeRequestProcessor,
  ],
})
export class ExchangeRequestsModule {}
