import { Module } from '@nestjs/common';
import { AdminPolicy } from './admin.policy.js';
import { AdminUsersController } from './admin-users.controller.js';
import { AdminUsersService } from './admin-users.service.js';

@Module({
  controllers: [AdminUsersController],
  providers: [AdminUsersService, AdminPolicy],
})
export class AdminModule {}
