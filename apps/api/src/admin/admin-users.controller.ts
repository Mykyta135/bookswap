import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiCreatedResponse, ApiOkResponse } from '@nestjs/swagger';
import { idParam } from '../common/id-param.js';
import type { User } from '../users/user.js';
import { AdminPolicy } from './admin.policy.js';
import {
  adminUserPageSchema,
  adminUserSchema,
  createUserSchema,
  listUsersQuerySchema,
  updateUserSchema,
  type CreateUserDto,
  type ListUsersQuery,
  type UpdateUserDto,
} from './admin-users.schemas.js';
import { AdminUsersService } from './admin-users.service.js';

/** User management. Every route: ADMIN only (403 for a USER, 401 for a guest). */
@Controller('admin/users')
@Can(AdminPolicy, 'manageUsers')
export class AdminUsersController {
  constructor(private readonly adminUsersService: AdminUsersService) {}

  @Get()
  @ApiOkResponse({ standardSchema: adminUserPageSchema })
  findAll(@Query({ schema: listUsersQuerySchema }) query: ListUsersQuery) {
    return this.adminUsersService.findAll(query);
  }

  @Post()
  @ApiCreatedResponse({ standardSchema: adminUserSchema })
  create(@Body({ schema: createUserSchema }) dto: CreateUserDto) {
    return this.adminUsersService.create(dto);
  }

  @Patch(':id')
  @ApiOkResponse({ standardSchema: adminUserSchema })
  update(
    @CurrentUser() actor: User,
    @Param('id', idParam) id: string,
    @Body({ schema: updateUserSchema }) dto: UpdateUserDto,
  ) {
    return this.adminUsersService.update(actor, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() actor: User, @Param('id', idParam) id: string) {
    return this.adminUsersService.remove(actor, id);
  }
}
