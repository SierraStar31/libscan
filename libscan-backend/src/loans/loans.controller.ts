import {
  ConflictException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Res,
  UseGuards,
} from "@nestjs/common";
import type { Response } from "express";
import { CurrentUser, SessionUser } from "../auth/session-user";
import { SessionAuthGuard } from "../auth/session-auth.guard";
import { LoansService } from "./loans.service";

@Controller("api/loans")
@UseGuards(SessionAuthGuard)
export class LoansController {
  constructor(private readonly loans: LoansService) {}

  @Get(":id/calendar.ics")
  async calendarIcs(
    @Param("id") id: string,
    @CurrentUser() user: SessionUser,
    @Res() res: Response,
  ) {
    const result = await this.loans.loanIcs(user.id, id);

    if (result.status === "not_found") {
      throw new NotFoundException({ message: "Pinjaman tidak ditemukan" });
    }
    if (result.status === "inactive") {
      throw new ConflictException({ message: "Pinjaman sudah tidak aktif" });
    }

    res.set({
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="jatuh-tempo-${result.code}.ics"`,
      "Content-Length": String(new TextEncoder().encode(result.body).length),
      "Cache-Control": "private, no-cache",
    });
    res.send(result.body);
  }
}
