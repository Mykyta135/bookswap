import { Controller, Delete, Get, HttpCode, Param, Query } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiOkResponse } from '@nestjs/swagger';
import { idParam } from '../common/id-param.js';
import type { User } from '../users/user.js';
import { bookPageSchema, bookSchema, listBooksQuerySchema, type ListBooksQuery } from './books.schemas.js';
import { BooksService } from './books.service.js';

/** The public catalogue. */
@Controller('books')
export class BooksController {
  constructor(private readonly booksService: BooksService) {}

  @Public()
  @Get()
  @ApiOkResponse({ standardSchema: bookPageSchema })
  findAll(@Query({ schema: listBooksQuerySchema }) query: ListBooksQuery) {
    return this.booksService.findAll(query);
  }

  @Public()
  @Get(':id')
  @ApiOkResponse({ standardSchema: bookSchema })
  findOne(@Param('id', idParam) id: string) {
    return this.booksService.findOne(id);
  }

  /** The owner, or an admin. Checked in the service against the loaded book (BookPolicy.delete). */
  @Delete(':id')
  @HttpCode(204)
  @Can.Anyone()
  remove(@CurrentUser() user: User, @Param('id', idParam) id: string) {
    return this.booksService.remove(user, id);
  }
}
