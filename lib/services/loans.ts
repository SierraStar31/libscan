import { prisma } from "@/lib/db";
import { LOAN_DAYS, MAX_ACTIVE_LOANS, MAX_RENEWALS, RENEW_DAYS } from "@/lib/constants";
import { addDays, endOfDayInZone } from "@/lib/time";

export type BorrowResult =
  | {
      ok: true;
      loan: {
        id: string;
        title: string;
        code: string;
        borrowedAt: Date;
        dueDate: Date;
      };
      quota: { active: number; max: number };
    }
  | { ok: false; reason: string };

export async function borrowCopy(
  userId: string,
  rawCode: string,
): Promise<BorrowResult> {
  const code = rawCode.trim().toUpperCase();
  const now = new Date();
  const dueDate = endOfDayInZone(now, LOAN_DAYS);

  try {
    return await prisma.$transaction(async (tx) => {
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

export type RenewResult =
  | { ok: true; dueDate: Date; title: string }
  | { ok: false; reason: string };

export async function renewLoan(
  userId: string,
  loanId: string,
): Promise<RenewResult> {
  const now = new Date();

  const loan = await prisma.loan.findFirst({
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

  const newDueDate = addDays(loan.dueDate, RENEW_DAYS);

  const updated = await prisma.loan.updateMany({
    where: { id: loan.id, status: "ACTIVE", renewCount: loan.renewCount },
    data: { dueDate: newDueDate, renewCount: { increment: 1 } },
  });

  if (updated.count === 0) return { ok: false, reason: "LOAN_CHANGED" };

  return { ok: true, dueDate: newDueDate, title: loan.copy.book.title };
}
