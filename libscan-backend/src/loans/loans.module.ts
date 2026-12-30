import { Module } from "@nestjs/common";
import { LoansController } from "./loans.controller";
import { LoansService } from "./loans.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../auth/roles.guard";

@Module({
  controllers: [LoansController],
  providers: [LoansService, JwtAuthGuard, RolesGuard],
})
export class LoansModule {}
