import { Module } from "@nestjs/common";
import { FinesController } from "./fines.controller";
import { FinesService } from "./fines.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../auth/roles.guard";

@Module({
  controllers: [FinesController],
  providers: [FinesService, JwtAuthGuard, RolesGuard],
})
export class FinesModule {}
