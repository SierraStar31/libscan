import { Body, Controller, Get, HttpCode, Post, Req, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { Request } from "express";
import { AuthService } from "./auth.service";
import { CurrentUser } from "./current-user.decorator";
import { JwtAuthGuard, type SessionUser } from "./jwt-auth.guard";
import { LoginDto } from "./dto/login.dto";
import {
  DemoLoginDto,
  ForgotPasswordDto,
  RegisterDto,
  ResendVerificationDto,
  ResetPasswordDto,
  ValidateResetTokenDto,
  VerifyEmailDto,
} from "./dto/auth.dto";

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("login")
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(200)
  login(@Body() body: LoginDto) {
    return this.auth.login(body.identifier, body.password);
  }

  @Post("register")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  register(@Body() body: RegisterDto) {
    return this.auth.register(body);
  }

  @Post("verify-email")
  @HttpCode(200)
  verifyEmail(@Body() body: VerifyEmailDto) {
    return this.auth.verifyEmail(body.token);
  }

  @Post("resend-verification")
  @Throttle({ default: { limit: 3, ttl: 3_600_000 } })
  @HttpCode(200)
  resendVerification(@Body() body: ResendVerificationDto) {
    return this.auth.resendVerification(body.identifier);
  }

  @Post("forgot-password")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(202)
  forgotPassword(@Body() body: ForgotPasswordDto) {
    return this.auth.requestPasswordReset(body.identifier);
  }

  @Post("validate-verify-token")
  @HttpCode(200)
  validateVerifyToken(@Body() body: VerifyEmailDto) {
    return this.auth.validateVerifyToken(body.token);
  }

  @Post("validate-reset-token")
  @HttpCode(200)
  validateResetToken(@Body() body: ValidateResetTokenDto) {
    return this.auth.validateResetToken(body.token);
  }

  @Post("reset-password")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(200)
  resetPassword(@Body() body: ResetPasswordDto) {
    return this.auth.resetPassword(body);
  }

  @Post("demo-login")
  @HttpCode(200)
  demoLogin(@Body() body: DemoLoginDto) {
    return this.auth.demoLogin(body.email);
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: SessionUser) {
    return this.auth.me(user.id);
  }

  @Post("logout")
  @HttpCode(200)
  logout(@Req() _request: Request) {
    return { status: "ok" };
  }
}
