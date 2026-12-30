import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { FinesService } from "./fines.service";
import { JwtAuthGuard, type SessionUser } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../auth/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { CurrentUser } from "../auth/current-user.decorator";
import { IsOptional, IsString } from "class-validator";

class PayFineDto {
  @IsOptional()
  @IsString()
  note?: string;
}

class ListFinesDto {
  @IsOptional()
  @IsString()
  paid?: string;

  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  page?: string;

  @IsOptional()
  limit?: string;
}

@Controller("fines")
@UseGuards(JwtAuthGuard, RolesGuard)
export class FinesController {
  constructor(private readonly fines: FinesService) {}

  @Get("me")
  my(@CurrentUser() user: SessionUser) {
    return this.fines.mine(user.id);
  }

  // Harus didaftarkan sebelum `:id/pay`.
  @Get("summary")
  @Roles("STAFF", "ADMIN")
  summary() {
    return this.fines.summary();
  }

  @Get()
  @Roles("STAFF", "ADMIN")
  list(@Query() query: ListFinesDto) {
    return this.fines.list(query);
  }

  @Post(":id/pay")
  @Roles("STAFF", "ADMIN")
  @HttpCode(200)
  pay(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: PayFineDto,
  ) {
    return this.fines.pay(user.id, id, body.note);
  }

  @Post("user/:userId/pay-all")
  @Roles("STAFF", "ADMIN")
  @HttpCode(200)
  payAll(
    @CurrentUser() user: SessionUser,
    @Param("userId") userId: string,
    @Body() body: PayFineDto,
  ) {
    return this.fines.payAll(user.id, userId, body.note);
  }
}
