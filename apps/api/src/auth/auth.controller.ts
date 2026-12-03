import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Logger,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { CurrentUser, PasswordResetService, Public, TokenService } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiCreatedResponse, ApiOkResponse } from '@nestjs/swagger';
import { SkipThrottle, Throttle, hours, minutes } from '@nestjs/throttler';
import type { User } from '../users/user.js';
import { userSchema } from '../users/user.schemas.js';
import {
  authResponseSchema,
  forgotPasswordSchema,
  loginSchema,
  refreshTokenSchema,
  registerSchema,
  resetPasswordSchema,
  tokenPairSchema,
  type ForgotPasswordDto,
  type LoginDto,
  type RefreshTokenDto,
  type RegisterDto,
  type ResetPasswordDto,
} from './auth.schemas.js';
import { CredentialsService } from './credentials.service.js';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly credentialsService: CredentialsService,
    private readonly tokenService: TokenService,
    private readonly passwordResetService: PasswordResetService,
  ) {}

  // A new address every time, so it's limited per IP, not per account.
  @Public()
  @SkipThrottle({ account: true })
  @Throttle({ default: { limit: 10, ttl: hours(1) } })
  @Post('register')
  @ApiCreatedResponse({ standardSchema: authResponseSchema })
  async register(@Body({ schema: registerSchema }) body: RegisterDto) {
    const user = await this.credentialsService.register(body);
    return { user, ...(await this.issueTokens(user)) };
  }

  @Public()
  @Throttle({ default: { limit: 30, ttl: minutes(15) }, account: { limit: 5, ttl: minutes(15) } })
  @Post('login')
  @HttpCode(200)
  @ApiOkResponse({ standardSchema: authResponseSchema })
  async login(@Body({ schema: loginSchema }) body: LoginDto) {
    const user = await this.credentialsService.verify(body.email, body.password);
    if (!user) {
      // No address in the log: it's personal data, and the per-account throttle already stops guessing.
      this.logger.warn('Sign-in failed');
      throw new UnauthorizedException('Invalid email or password');
    }
    return { user, ...(await this.issueTokens(user)) };
  }

  /**
   * Always 204, at once: the account lookup and the email happen after the response, so neither the
   * answer nor its timing tells which addresses are registered.
   */
  @Public()
  @Throttle({ default: { limit: 10, ttl: hours(1) }, account: { limit: 3, ttl: hours(1) } })
  @Post('forgot-password')
  @HttpCode(204)
  forgotPassword(@Body({ schema: forgotPasswordSchema }) body: ForgotPasswordDto): void {
    this.passwordResetService.request(body.email);
  }

  /** Sets the new password, burns the link and signs the account out everywhere. */
  @Public()
  @Post('reset-password')
  @HttpCode(204)
  async resetPassword(@Body({ schema: resetPasswordSchema }) body: ResetPasswordDto): Promise<void> {
    const result = await this.passwordResetService.reset(body.token, body.password);
    if (!result) {
      throw new BadRequestException('This reset link is invalid or has expired. Ask for a new one.');
    }
  }

  /** Rotates the refresh token. A reused (stolen) one revokes its whole family: 401 for everyone holding it. */
  @Public()
  @Post('refresh')
  @HttpCode(200)
  @ApiOkResponse({ standardSchema: tokenPairSchema })
  refresh(@Body({ schema: refreshTokenSchema }) body: RefreshTokenDto) {
    return this.tokenService.refresh(body.refreshToken);
  }

  /** Signs this device out. Unknown tokens get the same answer (RFC 7009). */
  @Public()
  @Post('logout')
  @HttpCode(204)
  async logout(@Body({ schema: refreshTokenSchema }) body: RefreshTokenDto): Promise<void> {
    await this.tokenService.revoke(body.refreshToken);
  }

  @Get('me')
  @Can.Anyone()
  @ApiOkResponse({ standardSchema: userSchema })
  me(@CurrentUser() user: User) {
    return user;
  }

  private issueTokens(user: User) {
    return this.tokenService.issue(user.id, { method: 'password', claims: { amr: ['pwd'] } });
  }
}
