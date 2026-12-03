import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiCreatedResponse, ApiOkResponse } from '@nestjs/swagger';
import { idParam } from '../common/id-param.js';
import { paginationQuerySchema, type PaginationQuery } from '../common/pagination.js';
import {
  bookPageSchema,
  bookSchema,
  createBookSchema,
  updateBookSchema,
  type CreateBookDto,
  type UpdateBookDto,
} from './books.schemas.js';
import { BooksService } from './books.service.js';

/** The signed-in user's own books. Every query is scoped by the id from the token, never from the request. */
@Controller('me/books')
@Can.Anyone()
export class MyBooksController {
  constructor(private readonly booksService: BooksService) {}

  @Get()
  @ApiOkResponse({ standardSchema: bookPageSchema })
  findAll(
    @CurrentUser('id') userId: string,
    @Query({ schema: paginationQuerySchema }) query: PaginationQuery,
  ) {
    return this.booksService.findOwned(userId, query);
  }

  @Post()
  @ApiCreatedResponse({ standardSchema: bookSchema })
  create(@CurrentUser('id') userId: string, @Body({ schema: createBookSchema }) dto: CreateBookDto) {
    return this.booksService.create(userId, dto);
  }

  @Patch(':id')
  @ApiOkResponse({ standardSchema: bookSchema })
  update(
    @CurrentUser('id') userId: string,
    @Param('id', idParam) id: string,
    @Body({ schema: updateBookSchema }) dto: UpdateBookDto,
  ) {
    return this.booksService.update(userId, id, dto);
  }
}
