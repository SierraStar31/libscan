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
import { LoansService } from "./loans.service";
import { JwtAuthGuard, type SessionUser } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../auth/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { CurrentUser } from "../auth/current-user.decorator";
import { fail } from "../common/errors";
import { BorrowDto, ListLoansDto, MarkLostDto, ReturnDto } from "./dto/loans.dto";
import { reasonMessage } from "../common/reasons";

@Controller("loans")
@UseGuards(JwtAuthGuard, RolesGuard)
export class LoansController {
  constructor(private readonly loans: LoansService) {}

  @Post("borrow")
  @HttpCode(200)
  async borrow(@CurrentUser() user: SessionUser, @Body() body: BorrowDto) {
    const result = await this.loans.borrow(user.id, body.code);
    if (!result.ok) fail(result.reason, reasonMessage(result.reason));
    return result;
  }

  @Post("return")
  @Roles("STAFF", "ADMIN")
  @HttpCode(200)
  async returnCopy(@CurrentUser() user: SessionUser, @Body() body: ReturnDto) {
    const result = await this.loans.returnCopy(user.id, body.code);
    if (!result.ok) fail(result.reason, reasonMessage(result.reason));
    return result;
  }

  @Post(":id/renew")
  @HttpCode(200)
  async renew(@CurrentUser() user: SessionUser, @Param("id") id: string) {
    const result = await this.loans.renew(user.id, id);
    if (!result.ok) fail(result.reason, reasonMessage(result.reason));
    return result;
  }

  @Post(":id/mark-lost")
  @Roles("STAFF", "ADMIN")
  @HttpCode(200)
  async markLost(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body() body: MarkLostDto,
  ) {
    const result = await this.loans.markLost(user.id, id, body?.note);
    if (!result.ok) fail(result.reason, reasonMessage(result.reason));
    return result;
  }

  // Harus didaftarkan sebelum `:id`.
  @Get("me/summary")
  mySummary(@CurrentUser() user: SessionUser) {
    return this.loans.myLoanSummary(user.id);
  }

  @Get("me/history")
  myHistory(@CurrentUser() user: SessionUser) {
    return this.loans.myLoanHistory(user.id);
  }

  @Get("me/fines")
  myFines(@CurrentUser() user: SessionUser) {
    return this.loans.myFines(user.id);
  }

  @Get("me")
  myLoans(@CurrentUser() user: SessionUser) {
    return this.loans.myLoans(user.id);
  }

  @Get("summary")
  @Roles("STAFF", "ADMIN")
  summary() {
    return this.loans.loanSummary();
  }

  @Get()
  @Roles("STAFF", "ADMIN")
  list(@Query() query: ListLoansDto) {
    return this.loans.listLoans(query);
  }

  @Get(":id")
  @Roles("STAFF", "ADMIN")
  detail(@Param("id") id: string) {
    return this.loans.loanDetail(id);
  }
}
