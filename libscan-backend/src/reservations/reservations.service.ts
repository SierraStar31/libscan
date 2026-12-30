import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { fail } from "../common/errors";
import { MAX_ACTIVE_RESERVATIONS } from "../config/constants";
import { promoteNextForCopy } from "../loans/reservation-queue.service";
import { reasonMessage } from "../common/reasons";

export type ReservationBlockReason =
  | "BOOK_NOT_FOUND"
  | "COPY_AVAILABLE_NOW"
  | "NO_COPIES_IN_CIRCULATION"
  | "ALREADY_RESERVED"
  | "ALREADY_BORROWING_TITLE"
  | "RESERVATION_LIMIT_REACHED"
  | "HAS_UNPAID_FINE"
  | "HAS_OVERDUE_LOAN";


@Injectable()
export class ReservationsService {
  constructor(private readonly prisma: PrismaService) {}

  async eligibility(userId: string, bookId: string) {
    const now = new Date();

    const [
      book,
      availableCopy,
      circulatingCopy,
      activeReservation,
      borrowingTitle,
      activeCount,
      unpaidFine,
      overdueLoan,
    ] = await Promise.all([
      this.prisma.book.findFirst({
        where: { id: bookId, deletedAt: null },
        select: { id: true },
      }),
      this.prisma.bookCopy.findFirst({
        where: { bookId, status: "AVAILABLE" },
        select: { id: true },
      }),
      this.prisma.bookCopy.findFirst({
        where: { bookId, status: { in: ["BORROWED", "RESERVED"] } },
        select: { id: true },
      }),
      this.prisma.reservation.findFirst({
        where: { userId, bookId, status: { in: ["WAITING", "READY"] } },
        select: { id: true },
      }),
      this.prisma.loan.findFirst({
        where: { userId, status: "ACTIVE", copy: { bookId } },
        select: { id: true },
      }),
      this.prisma.reservation.count({
        where: { userId, status: { in: ["WAITING", "READY"] } },
      }),
      this.prisma.fine.findFirst({
        where: { paid: false, loan: { userId } },
        select: { id: true },
      }),
      this.prisma.loan.findFirst({
        where: { userId, status: "ACTIVE", dueDate: { lt: now } },
        select: { id: true },
      }),
    ]);

    let reason: ReservationBlockReason | null = null;

    if (!book) reason = "BOOK_NOT_FOUND";
    else if (availableCopy) reason = "COPY_AVAILABLE_NOW";
    else if (!circulatingCopy) reason = "NO_COPIES_IN_CIRCULATION";
    else if (activeReservation) reason = "ALREADY_RESERVED";
    else if (borrowingTitle) reason = "ALREADY_BORROWING_TITLE";
    else if (activeCount >= MAX_ACTIVE_RESERVATIONS)
      reason = "RESERVATION_LIMIT_REACHED";
    else if (unpaidFine) reason = "HAS_UNPAID_FINE";
    else if (overdueLoan) reason = "HAS_OVERDUE_LOAN";

    return { canReserve: reason === null, reason };
  }

  async reserve(userId: string, bookId: string) {
    if (!bookId) fail("VALIDATION_FAILED", "Judul tidak dikenali", { bookId: "Judul tidak dikenali" });

    const { canReserve, reason } = await this.eligibility(userId, bookId);
    if (!canReserve && reason) {
      fail(reason, reasonMessage(reason));
    }

    try {
      return await this.prisma.reservation.create({
        data: { userId, bookId },
        select: { id: true, status: true, createdAt: true },
      });
    } catch {
      fail("ALREADY_RESERVED", "Kamu sudah punya reservasi aktif untuk judul ini");
    }
  }

  async list(userId: string) {
    const rows = await this.prisma.reservation.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        status: true,
        createdAt: true,
        readyAt: true,
        expiresAt: true,
        cancelledAt: true,
        book: { select: { id: true, title: true, author: true } },
        copy: { select: { code: true } },
      },
    });

    const active = rows.filter(
      (row) => row.status === "WAITING" || row.status === "READY",
    );
    const history = rows.filter(
      (row) => row.status !== "WAITING" && row.status !== "READY",
    );

    const withPosition = await Promise.all(
      active.map(async (row) => {
        if (row.status !== "WAITING") return { ...row, position: null };
        const ahead = await this.prisma.reservation.count({
          where: {
            bookId: row.book.id,
            status: "WAITING",
            createdAt: { lt: row.createdAt },
          },
        });
        return { ...row, position: ahead + 1 };
      }),
    );

    return { active: withPosition, history };
  }

  async cancel(userId: string, reservationId: string) {
    const reservation = await this.prisma.reservation.findFirst({
      where: { id: reservationId, userId },
      select: { id: true, status: true, bookId: true, copyId: true },
    });

    if (
      !reservation ||
      (reservation.status !== "WAITING" && reservation.status !== "READY")
    ) {
      fail("NOT_CANCELLABLE", "Reservasi tidak bisa dibatalkan");
    }

    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.reservation.updateMany({
        where: { id: reservation.id, status: reservation.status },
        data: { status: "CANCELLED", cancelledAt: new Date() },
      });

      if (updated.count === 0) return;

      if (reservation.status === "READY" && reservation.copyId) {
        await promoteNextForCopy(tx, reservation.bookId, reservation.copyId);
      }
    });

    return { status: "CANCELLED" };
  }

  async readyBanner(userId: string) {
    return this.prisma.reservation.findFirst({
      where: { userId, status: "READY" },
      orderBy: { readyAt: "asc" },
      select: {
        id: true,
        expiresAt: true,
        book: { select: { title: true } },
        copy: { select: { code: true } },
      },
    });
  }
}
