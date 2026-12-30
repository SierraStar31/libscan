import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { fail } from "../common/errors";
import {
  FINE_PER_DAY,
  LOAN_DAYS,
  MAX_ACTIVE_LOANS,
  MAX_RENEWALS,
  RENEW_DAYS,
} from "../config/constants";
import { endOfDayInZone, startOfDayInZone } from "../time";
import { calendarDayDiff } from "../time";
import { promoteNextForCopy } from "./reservation-queue.service";

export type BorrowResult =
  | {
      ok: true;
      loan: { id: string; title: string; code: string; borrowedAt: Date; dueDate: Date };
      quota: { active: number; max: number };
    }
  | { ok: false; reason: string };

@Injectable()
export class LoansService {
  constructor(private readonly prisma: PrismaService) {}

  async borrow(userId: string, rawCode: string): Promise<BorrowResult> {
    const code = rawCode.trim().toUpperCase();
    const now = new Date();
    const dueDate = endOfDayInZone(now, LOAN_DAYS);

    try {
      return await this.prisma.$transaction(async (tx) => {
        const copy = await tx.bookCopy.findUnique({
          where: { code },
          select: {
            id: true,
            status: true,
            bookId: true,
            book: { select: { title: true } },
          },
        });

        if (!copy) return { ok: false, reason: "COPY_NOT_FOUND" } as const;

        const [unpaidFine, overdueLoan, activeCount, sameTitleLoan] =
          await Promise.all([
            tx.fine.findFirst({
              where: { paid: false, loan: { userId } },
              select: { id: true },
            }),
            tx.loan.findFirst({
              where: { userId, status: "ACTIVE", dueDate: { lt: now } },
              select: { id: true },
            }),
            tx.loan.count({ where: { userId, status: "ACTIVE" } }),
            tx.loan.findFirst({
              where: { userId, status: "ACTIVE", copy: { bookId: copy.bookId } },
              select: { id: true },
            }),
          ]);

        const borrowedByMe = await tx.loan.findFirst({
          where: { userId, copyId: copy.id, status: "ACTIVE" },
          select: { id: true },
        });

        if (copy.status === "LOST") return { ok: false, reason: "COPY_LOST" } as const;
        if (borrowedByMe) return { ok: false, reason: "BORROWED_BY_YOU" } as const;

        let readyReservationId: string | null = null;
        if (copy.status === "RESERVED") {
          const reservation = await tx.reservation.findFirst({
            where: { copyId: copy.id, userId, status: "READY" },
            select: { id: true, expiresAt: true },
          });
          if (
            !reservation ||
            (reservation.expiresAt && reservation.expiresAt.getTime() < now.getTime())
          ) {
            return { ok: false, reason: "COPY_RESERVED_FOR_OTHER" } as const;
          }
          readyReservationId = reservation.id;
        } else if (copy.status !== "AVAILABLE") {
          return { ok: false, reason: "COPY_NOT_AVAILABLE" } as const;
        }

        if (unpaidFine) return { ok: false, reason: "HAS_UNPAID_FINE" } as const;
        if (overdueLoan) return { ok: false, reason: "HAS_OVERDUE_LOAN" } as const;
        if (activeCount >= MAX_ACTIVE_LOANS) {
          return { ok: false, reason: "LOAN_LIMIT_REACHED" } as const;
        }
        if (sameTitleLoan) {
          return { ok: false, reason: "ALREADY_BORROWING_TITLE" } as const;
        }

        const updated = await tx.bookCopy.updateMany({
          where: { id: copy.id, status: copy.status },
          data: { status: "BORROWED" },
        });
        if (updated.count === 0) {
          return { ok: false, reason: "COPY_NOT_AVAILABLE" } as const;
        }

        const created = await tx.loan.create({
          data: {
            userId,
            copyId: copy.id,
            borrowedAt: now,
            dueDate,
            status: "ACTIVE",
          },
          select: { id: true, borrowedAt: true, dueDate: true },
        });

        if (readyReservationId) {
          await tx.reservation.updateMany({
            where: { id: readyReservationId, status: "READY" },
            data: { status: "FULFILLED" },
          });
        }

        return {
          ok: true as const,
          loan: {
            id: created.id,
            title: copy.book.title,
            code,
            borrowedAt: created.borrowedAt,
            dueDate: created.dueDate,
          },
          quota: { active: activeCount + 1, max: MAX_ACTIVE_LOANS },
        };
      });
    } catch {
      return { ok: false, reason: "COPY_NOT_AVAILABLE" };
    }
  }

  async renew(
    userId: string,
    loanId: string,
  ): Promise<{ ok: true; dueDate: Date; title: string } | { ok: false; reason: string }> {
    const now = new Date();

    const loan = await this.prisma.loan.findFirst({
      where: { id: loanId, userId },
      select: {
        id: true,
        status: true,
        dueDate: true,
        renewCount: true,
        copy: {
          select: {
            book: {
              select: {
                title: true,
                _count: {
                  select: { reservations: { where: { status: "WAITING" } } },
                },
              },
            },
          },
        },
      },
    });

    if (!loan) return { ok: false, reason: "LOAN_NOT_FOUND" };
    if (loan.status !== "ACTIVE") return { ok: false, reason: "LOAN_NOT_ACTIVE" };
    if (loan.dueDate.getTime() < now.getTime())
      return { ok: false, reason: "LOAN_OVERDUE" };
    if (loan.renewCount >= MAX_RENEWALS)
      return { ok: false, reason: "RENEWAL_LIMIT_REACHED" };
    if (loan.copy.book._count.reservations > 0)
      return { ok: false, reason: "BOOK_HAS_WAITING_RESERVATIONS" };

    const newDueDate = endOfDayInZone(loan.dueDate, RENEW_DAYS);

    const updated = await this.prisma.loan.updateMany({
      where: { id: loan.id, status: "ACTIVE", renewCount: loan.renewCount },
      data: { dueDate: newDueDate, renewCount: { increment: 1 } },
    });

    if (updated.count === 0) return { ok: false, reason: "LOAN_CHANGED" };

    return { ok: true, dueDate: newDueDate, title: loan.copy.book.title };
  }

  async returnCopy(staffId: string, rawCode: string) {
    const code = rawCode.trim().toUpperCase();
    const now = new Date();

    const copy = await this.prisma.bookCopy.findUnique({
      where: { code },
      select: {
        id: true,
        code: true,
        status: true,
        bookId: true,
        book: { select: { title: true } },
        loans: {
          where: { status: "ACTIVE" },
          select: {
            id: true,
            dueDate: true,
            borrowedAt: true,
            user: { select: { name: true, nim: true } },
          },
        },
      },
    });

    if (!copy) return { ok: false as const, reason: "COPY_NOT_FOUND" };
    if (copy.status === "LOST") return { ok: false as const, reason: "COPY_MARKED_LOST" };

    const loan = copy.loans[0];
    if (!loan) return { ok: false as const, reason: "NO_ACTIVE_LOAN" };

    const daysLate = Math.max(0, calendarDayDiff(now, loan.dueDate));
    const fine = daysLate * FINE_PER_DAY;

    try {
      const result = await this.prisma.$transaction(async (tx) => {
        const updated = await tx.loan.updateMany({
          where: { id: loan.id, status: "ACTIVE" },
          data: { status: "RETURNED", returnedAt: now, returnedById: staffId },
        });
        if (updated.count === 0) return { ok: false as const, reason: "NO_ACTIVE_LOAN" };

        if (fine > 0) {
          await tx.fine.create({
            data: { loanId: loan.id, type: "LATE", amount: fine },
          });
        }

        const promotedId = await promoteNextForCopy(tx, copy.bookId, copy.id);

        let reservedFor: string | null = null;
        if (promotedId) {
          const holder = await tx.reservation.findUnique({
            where: { id: promotedId },
            select: { user: { select: { name: true } } },
          });
          reservedFor = holder?.user.name ?? null;
        }

        return { ok: true as const, promoted: Boolean(promotedId), reservedFor };
      });

      if (!result.ok) return { ok: false as const, reason: result.reason };

      return {
        ok: true as const,
        member: { name: loan.user.name, nim: loan.user.nim },
        title: copy.book.title,
        code: copy.code,
        borrowedAt: loan.borrowedAt,
        dueDate: loan.dueDate,
        returnedAt: now,
        daysLate,
        fine,
        outcome: (fine > 0 ? "late" : result.promoted ? "reserved" : "available") as
          | "late"
          | "reserved"
          | "available",
        reservedFor: result.reservedFor,
      };
    } catch {
      return { ok: false as const, reason: "RETURN_FAILED" };
    }
  }

  async markLost(staffId: string, loanId: string, note?: string) {
    const now = new Date();

    const loan = await this.prisma.loan.findFirst({
      where: { id: loanId },
      select: {
        id: true,
        status: true,
        copyId: true,
        copy: {
          select: {
            code: true,
            bookId: true,
            book: { select: { title: true, price: true } },
          },
        },
        user: { select: { name: true, nim: true } },
      },
    });

    if (!loan) return { ok: false as const, reason: "LOAN_NOT_FOUND" };
    if (loan.status !== "ACTIVE") return { ok: false as const, reason: "LOAN_NOT_ACTIVE" };

    const amount = loan.copy.book.price;

    try {
      await this.prisma.$transaction(async (tx) => {
        const updated = await tx.loan.updateMany({
          where: { id: loan.id, status: "ACTIVE" },
          data: {
            status: "LOST",
            lostAt: now,
            lostById: staffId,
            lostNote: note?.trim() ? note.trim() : null,
          },
        });
        if (updated.count === 0) throw new Error("LOAN_CHANGED");

        await tx.bookCopy.update({
          where: { id: loan.copyId },
          data: { status: "LOST" },
        });

        await tx.fine.create({
          data: { loanId: loan.id, type: "LOST", amount },
        });

        // PRD-014: reservasi READY di eksemplar ini kembali WAITING.
        await tx.reservation.updateMany({
          where: { copyId: loan.copyId, status: "READY" },
          data: { status: "WAITING", copyId: null, readyAt: null, expiresAt: null },
        });
      });

      return {
        ok: true as const,
        member: { name: loan.user.name, nim: loan.user.nim },
        title: loan.copy.book.title,
        code: loan.copy.code,
        amount,
      };
    } catch {
      return { ok: false as const, reason: "LOAN_CHANGED" };
    }
  }

  async myLoans(userId: string) {
    const now = new Date();

    const rows = await this.prisma.loan.findMany({
      where: { userId, status: "ACTIVE" },
      orderBy: { dueDate: "asc" },
      select: {
        id: true,
        borrowedAt: true,
        dueDate: true,
        renewCount: true,
        copy: {
          select: {
            code: true,
            book: {
              select: {
                id: true,
                title: true,
                author: true,
                _count: {
                  select: { reservations: { where: { status: "WAITING" } } },
                },
              },
            },
          },
        },
      },
    });

    return rows.map((row) => {
      const daysLeft = calendarDayDiff(row.dueDate, now);
      const overdue = daysLeft < 0;
      const waiting = row.copy.book._count.reservations;

      let blockedReason: string | null = null;
      if (overdue) blockedReason = "LOAN_OVERDUE";
      else if (row.renewCount >= MAX_RENEWALS) blockedReason = "RENEWAL_LIMIT_REACHED";
      else if (waiting > 0) blockedReason = "BOOK_HAS_WAITING_RESERVATIONS";

      return {
        id: row.id,
        code: row.copy.code,
        bookId: row.copy.book.id,
        title: row.copy.book.title,
        author: row.copy.book.author,
        borrowedAt: row.borrowedAt,
        dueDate: row.dueDate,
        renewCount: row.renewCount,
        daysLeft,
        overdue,
        estimatedFine: overdue ? Math.abs(daysLeft) * FINE_PER_DAY : 0,
        canRenew: blockedReason === null,
        blockedReason,
        waiting,
      };
    });
  }

  async myLoanSummary(userId: string) {
    const now = new Date();

    const [activeLoans, unpaidFines] = await Promise.all([
      this.prisma.loan.findMany({
        where: { userId, status: "ACTIVE" },
        select: { dueDate: true },
      }),
      this.prisma.fine.aggregate({
        where: { paid: false, loan: { userId } },
        _sum: { amount: true },
        _count: { _all: true },
      }),
    ]);

    const overdueCount = activeLoans.filter(
      (loan) => loan.dueDate.getTime() < now.getTime(),
    ).length;
    const unpaidTotal = unpaidFines._sum.amount ?? 0;

    return {
      activeCount: activeLoans.length,
      maxActive: MAX_ACTIVE_LOANS,
      overdueCount,
      unpaidFineTotal: unpaidTotal,
      unpaidFineCount: unpaidFines._count._all,
      blockedFromBorrowing: overdueCount > 0 || unpaidTotal > 0,
    };
  }

  async myLoanHistory(userId: string) {
    return this.prisma.loan.findMany({
      where: { userId, status: { in: ["RETURNED", "LOST"] } },
      orderBy: { borrowedAt: "desc" },
      take: 20,
      select: {
        id: true,
        status: true,
        borrowedAt: true,
        returnedAt: true,
        lostAt: true,
        copy: { select: { code: true, book: { select: { title: true } } } },
        fine: { select: { amount: true, paid: true, type: true } },
      },
    });
  }

  async loanSummary() {
    const now = new Date();
    const startOfToday = startOfDayInZone(now);
    const startOfTomorrow = startOfDayInZone(now, 1);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 86_400_000);

    const [active, overdue, dueToday, returnedLast7Days, lost] = await Promise.all([
      this.prisma.loan.count({ where: { status: "ACTIVE" } }),
      this.prisma.loan.count({ where: { status: "ACTIVE", dueDate: { lt: now } } }),
      this.prisma.loan.count({
        where: {
          status: "ACTIVE",
          dueDate: { gte: startOfToday, lt: startOfTomorrow },
        },
      }),
      this.prisma.loan.count({
        where: { status: "RETURNED", returnedAt: { gte: sevenDaysAgo } },
      }),
      this.prisma.loan.count({ where: { status: "LOST" } }),
    ]);

    return { active, overdue, dueToday, returnedLast7Days, lost };
  }

  async listLoans(filter: {
    status?: string;
    overdue?: string;
    q?: string;
    sort?: string;
    page?: string | number;
    limit?: string | number;
  }) {
    const page = Math.max(1, Number(filter.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filter.limit) || 20));
    const now = new Date();

    const where = {
      ...(filter.status === "active" ? { status: "ACTIVE" as const } : {}),
      ...(filter.status === "returned" ? { status: "RETURNED" as const } : {}),
      ...(filter.status === "lost" ? { status: "LOST" as const } : {}),
      ...(filter.overdue === "true" ? { status: "ACTIVE" as const, dueDate: { lt: now } } : {}),
      ...(filter.q
        ? {
            OR: [
              { user: { name: { contains: filter.q } } },
              { user: { nim: { startsWith: filter.q } } },
              { copy: { code: { contains: filter.q.toUpperCase() } } },
              { copy: { book: { title: { contains: filter.q } } } },
            ],
          }
        : {}),
    };

    const orderBy =
      filter.sort === "borrowed_desc"
        ? ({ borrowedAt: "desc" } as const)
        : ({ dueDate: "asc" } as const);

    const [rows, total] = await Promise.all([
      this.prisma.loan.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          status: true,
          borrowedAt: true,
          dueDate: true,
          returnedAt: true,
          lostAt: true,
          renewCount: true,
          user: { select: { name: true, nim: true } },
          copy: {
            select: { code: true, book: { select: { title: true, price: true } } },
          },
          fine: { select: { amount: true, paid: true, type: true } },
        },
      }),
      this.prisma.loan.count({ where }),
    ]);

    return {
      data: rows.map((row) => {
        const daysLate =
          row.status === "ACTIVE" ? Math.max(0, calendarDayDiff(now, row.dueDate)) : 0;
        return {
          ...row,
          daysLate,
          estimatedFine: daysLate * FINE_PER_DAY,
        };
      }),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async loanDetail(id: string) {
    const loan = await this.prisma.loan.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        borrowedAt: true,
        dueDate: true,
        returnedAt: true,
        lostAt: true,
        renewCount: true,
        user: { select: { id: true, name: true, nim: true } },
        copy: {
          select: {
            code: true,
            book: { select: { id: true, title: true, author: true, price: true } },
          },
        },
        returnedBy: { select: { name: true } },
        lostBy: { select: { name: true } },
        fine: {
          select: {
            id: true,
            type: true,
            amount: true,
            paid: true,
            paidAt: true,
            note: true,
            paidBy: { select: { name: true } },
          },
        },
      },
    });
    if (!loan) fail("NOT_FOUND", "Pinjaman tidak ditemukan");
    return loan;
  }

  async myFines(userId: string) {
    return this.prisma.fine.findMany({
      where: { loan: { userId } },
      orderBy: [{ paid: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        type: true,
        amount: true,
        paid: true,
        paidAt: true,
        createdAt: true,
        loan: {
          select: { copy: { select: { book: { select: { title: true } } } } },
        },
      },
    });
  }
}
