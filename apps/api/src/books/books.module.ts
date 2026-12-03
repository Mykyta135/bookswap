import { Module } from '@nestjs/common';
import { BookPolicy } from './book.policy.js';
import { BooksController } from './books.controller.js';
import { BooksService } from './books.service.js';
import { MyBooksController } from './my-books.controller.js';

@Module({
  controllers: [BooksController, MyBooksController],
  providers: [BooksService, BookPolicy],
  exports: [BooksService],
})
export class BooksModule {}
