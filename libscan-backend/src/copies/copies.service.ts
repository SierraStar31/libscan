import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { MAX_ACTIVE_LOANS } from "../config/constants";

@Injectable()
export class CopiesService {
  constructor(private readonly prisma: PrismaService) {}

  async preview(userId: string, code: string) {
    const copy = await this.prisma.bookCopy.findUnique({
      where: { code },
      select: {
        id: true,
        code: true,
        status: true,
        book: { select: { id: true, title: true, author: true } },
        loans: {
          where: { status: "ACTIVE" },
          select: { id: true, userId: true },
        },
        reservations: {
          where: { status: "READY" },
          select: { id: true, userId: true, expiresAt: true },
        },
      },
    });

    if (!copy) {
      return { found: false as const, reason: "COPY_NOT_FOUND" as const };
    }

    const now = new Date();
    const [activeCount, unpaidFine, overdueLoan, sameTitleLoan] = await Promise.all([
      this.prisma.loan.count({ where: { userId, status: "ACTIVE" } }),
      this.prisma.fine.findFirst({
        where: { paid: false, loan: { userId } },
        select: { id: true },
      }),
      this.prisma.loan.findFirst({
        where: { userId, status: "ACTIVE", dueDate: { lt: now } },
        select: { id: true },
      }),
      this.prisma.loan.findFirst({
        where: { userId, status: "ACTIVE", copy: { bookId: copy.book.id } },
        select: { id: true },
      }),
    ]);

    const heldForMe = copy.reservations.find(
      (reservation) =>
        reservation.userId === userId &&
        (!reservation.expiresAt || reservation.expiresAt.getTime() > now.getTime()),
    );
    const heldForOther = copy.reservations.some(
      (reservation) => reservation.userId !== userId,
    );
    const borrowedByMe = copy.loans.some((loan) => loan.userId === userId);

    let blockedReason: string | null = null;
    if (copy.status === "LOST") blockedReason = "COPY_LOST";
    else if (borrowedByMe) blockedReason = "BORROWED_BY_YOU";
    else if (copy.status === "RESERVED" && !heldForMe)
      blockedReason = heldForOther ? "COPY_RESERVED_FOR_OTHER" : "COPY_NOT_AVAILABLE";
    else if (copy.status !== "AVAILABLE" && copy.status !== "RESERVED")
      blockedReason = "COPY_NOT_AVAILABLE";
    else if (unpaidFine) blockedReason = "HAS_UNPAID_FINE";
    else if (overdueLoan) blockedReason = "HAS_OVERDUE_LOAN";
    else if (activeCount >= MAX_ACTIVE_LOANS) blockedReason = "LOAN_LIMIT_REACHED";
    else if (sameTitleLoan) blockedReason = "ALREADY_BORROWING_TITLE";

    return {
      found: true as const,
      copy: {
        id: copy.id,
        code: copy.code,
        status: copy.status,
        title: copy.book.title,
        author: copy.book.author,
        bookId: copy.book.id,
      },
      canBorrow: blockedReason === null,
      blockedReason,
      quota: { active: activeCount, max: MAX_ACTIVE_LOANS },
      fromReservation: Boolean(heldForMe),
    };
  }
}
