import { Body, Controller, Patch } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiOkResponse } from '@nestjs/swagger';
import { updateProfileSchema, userSchema, type UpdateProfileDto } from './user.schemas.js';
import { UsersService } from './users.service.js';

@Controller('me')
@Can.Anyone()
export class ProfileController {
  constructor(private readonly usersService: UsersService) {}

  @Patch()
  @ApiOkResponse({ standardSchema: userSchema })
  update(@CurrentUser('id') userId: string, @Body({ schema: updateProfileSchema }) dto: UpdateProfileDto) {
    return this.usersService.updateProfile(userId, dto);
  }
}
