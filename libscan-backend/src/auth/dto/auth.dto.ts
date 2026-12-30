import { IsString } from "class-validator";

export class RegisterDto {
  @IsString()
  nim!: string;

  @IsString()
  email!: string;

  @IsString()
  name!: string;

  @IsString()
  password!: string;

  @IsString()
  confirmation!: string;
}

export class ResendVerificationDto {
  @IsString()
  identifier!: string;
}

export class VerifyEmailDto {
  @IsString()
  token!: string;
}

export class ForgotPasswordDto {
  @IsString()
  identifier!: string;
}

export class ValidateResetTokenDto {
  @IsString()
  token!: string;
}

export class ResetPasswordDto {
  @IsString()
  token!: string;

  @IsString()
  password!: string;

  @IsString()
  confirmation!: string;
}

export class DemoLoginDto {
  @IsString()
  email!: string;
}
