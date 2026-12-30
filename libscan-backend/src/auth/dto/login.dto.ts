import { IsString, MinLength } from "class-validator";

export class LoginDto {
  @IsString()
  @MinLength(1, { message: "NIM atau email wajib diisi" })
  identifier!: string;

  @IsString()
  @MinLength(1, { message: "Password wajib diisi" })
  password!: string;
}
