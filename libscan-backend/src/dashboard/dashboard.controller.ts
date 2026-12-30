import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { DashboardService, type Period } from "./dashboard.service";
import { JwtAuthGuard, type SessionUser } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../auth/roles.guard";
import { Roles } from "../auth/roles.decorator";
import { CurrentUser } from "../auth/current-user.decorator";

@Controller("admin/dashboard")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("STAFF", "ADMIN")
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get("summary")
  summary(@Query("period") periodRaw?: string, @CurrentUser() user?: SessionUser) {
    const period = (Number(periodRaw) as Period) || 7;
    // PRD-015 FR-15: bagian anggota hanya untuk ADMIN.
    return this.dashboard.summary(period, user?.role === "ADMIN");
  }
}
