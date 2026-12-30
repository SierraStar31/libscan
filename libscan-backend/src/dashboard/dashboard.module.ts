import { Module } from "@nestjs/common";
import { DashboardController } from "./dashboard.controller";
import { DashboardService } from "./dashboard.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../auth/roles.guard";

@Module({
  controllers: [DashboardController],
  providers: [DashboardService, JwtAuthGuard, RolesGuard],
})
export class DashboardModule {}
