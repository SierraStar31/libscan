import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { IsString } from "class-validator";
import { ReservationsService } from "./reservations.service";
import { JwtAuthGuard, type SessionUser } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../auth/roles.guard";
import { CurrentUser } from "../auth/current-user.decorator";

class ReserveDto {
  @IsString()
  bookId!: string;
}

@Controller("reservations")
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReservationsController {
  constructor(private readonly reservations: ReservationsService) {}

  @Post()
  @HttpCode(200)
  reserve(@CurrentUser() user: SessionUser, @Body() body: ReserveDto) {
    return this.reservations.reserve(user.id, body.bookId);
  }

  @Get("me")
  me(@CurrentUser() user: SessionUser) {
    return this.reservations.list(user.id);
  }

  @Get("me/ready")
  ready(@CurrentUser() user: SessionUser) {
    return this.reservations.readyBanner(user.id);
  }

  @Get("eligibility/:bookId")
  eligibility(@CurrentUser() user: SessionUser, @Param("bookId") bookId: string) {
    return this.reservations.eligibility(user.id, bookId);
  }

  @Delete(":id")
  @HttpCode(200)
  cancel(@CurrentUser() user: SessionUser, @Param("id") id: string) {
    return this.reservations.cancel(user.id, id);
  }
}
