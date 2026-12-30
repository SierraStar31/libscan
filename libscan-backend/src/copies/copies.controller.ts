import { Controller, Get, Param, UseGuards } from "@nestjs/common";
import { CopiesService } from "./copies.service";
import { OptionalJwtGuard } from "../auth/optional-jwt.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { SessionUser } from "../auth/jwt-auth.guard";

@Controller("copies")
export class CopiesController {
  constructor(private readonly copies: CopiesService) {}

  @Get(":code")
  @UseGuards(OptionalJwtGuard)
  preview(@Param("code") code: string, @CurrentUser() user: SessionUser | null) {
    if (!user) {
      return { found: false as const, reason: "LOGIN_REQUIRED" as const };
    }
    return this.copies.preview(user.id, code);
  }
}
