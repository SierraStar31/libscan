import { IsOptional, IsString } from "class-validator";

export class BorrowDto {
  @IsString()
  code!: string;
}

export class ReturnDto {
  @IsString()
  code!: string;
}

export class ListLoansDto {
  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  overdue?: string;

  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsString()
  sort?: string;

  @IsOptional()
  page?: string;

  @IsOptional()
  limit?: string;
}

export class MarkLostDto {
  @IsOptional()
  @IsString()
  note?: string;
}
