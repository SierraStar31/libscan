import { Injectable } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { PrismaService } from "../prisma/prisma.service";
import { expireStaleReservations } from "../loans/reservation-queue.service";

/**
 * PRD-008 FR-10: reservasi READY yang lewat expiresAt dihanguskan tiap 15 menit,
 * lalu antrean dimajukan.
 */
@Injectable()
export class ReservationExpiryService {
  constructor(private readonly prisma: PrismaService) {}

  @Cron("0 */15 * * * *")
  async expireStale() {
    const expired = await expireStaleReservations(this.prisma);
    if (expired > 0) {
      console.log(`[reservasi] ${expired} reservasi kedaluwarsa dihanguskan`);
    }
    return expired;
  }
}
