import { Controller, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiCreatedResponse, ApiOkResponse } from '@nestjs/swagger';
import { Throttle, hours } from '@nestjs/throttler';
import { idParam } from '../common/id-param.js';
import { paginationQuerySchema, type PaginationQuery } from '../common/pagination.js';
import type { User } from '../users/user.js';
import { exchangeRequestSchema, incomingRequestPageSchema } from './exchange-requests.schemas.js';
import { ExchangeRequestsService } from './exchange-requests.service.js';

@Controller()
@Can.Anyone()
export class ExchangeRequestsController {
  constructor(private readonly exchangeRequestsService: ExchangeRequestsService) {}

  /**
   * Emails the owner the requester's name, email and books.
   * 403 on your own book, 422 if you have no books to offer, 409 if already requested.
   */
  @Post('books/:id/exchange-requests')
  @Throttle({ default: { limit: 10, ttl: hours(1) } })
  @ApiCreatedResponse({ standardSchema: exchangeRequestSchema })
  create(@CurrentUser() user: User, @Param('id', idParam) bookId: string) {
    return this.exchangeRequestsService.create(user, bookId);
  }

  @Get('me/exchange-requests/incoming')
  @ApiOkResponse({ standardSchema: incomingRequestPageSchema })
  findIncoming(
    @CurrentUser('id') userId: string,
    @Query({ schema: paginationQuerySchema }) query: PaginationQuery,
  ) {
    return this.exchangeRequestsService.findIncoming(userId, query);
  }

  @Patch('me/exchange-requests/:id/read')
  @HttpCode(204)
  markRead(@CurrentUser('id') userId: string, @Param('id', idParam) id: string) {
    return this.exchangeRequestsService.markRead(userId, id);
  }
}
