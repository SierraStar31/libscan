import { Module } from "@nestjs/common";
import { ReservationsController } from "./reservations.controller";
import { ReservationsService } from "./reservations.service";
import { ReservationExpiryService } from "./reservation-expiry.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../auth/roles.guard";

@Module({
  controllers: [ReservationsController],
  providers: [
    ReservationsService,
    ReservationExpiryService,
    JwtAuthGuard,
    RolesGuard,
  ],
})
export class ReservationsModule {}
