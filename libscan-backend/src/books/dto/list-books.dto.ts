import { IsOptional, IsString } from "class-validator";

export class ListBooksDto {
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  availableOnly?: string;

  @IsOptional()
  @IsString()
  sort?: string;

  @IsOptional()
  page?: string;

  @IsOptional()
  limit?: string;
}
