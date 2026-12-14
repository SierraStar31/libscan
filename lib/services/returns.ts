import { prisma } from "@/lib/db";
import { FINE_PER_DAY } from "@/lib/constants";
import { calendarDayDiff } from "@/lib/format";
import { promoteNextForCopy } from "@/lib/services/reservation-queue";

export type ReturnResult =
  | {
      ok: true;
      member: { name: string; nim: string | null };
      title: string;
      code: string;
      borrowedAt: Date;
      dueDate: Date;
      returnedAt: Date;
      daysLate: number;
      fine: number;
      outcome: "late" | "reserved" | "available";
      reservedFor: string | null;
    }
  | { ok: false; reason: string };

export async function returnCopy(
  staffId: string,
  rawCode: string,
): Promise<ReturnResult> {
  const code = rawCode.trim().toUpperCase();
  const now = new Date();

  const copy = await prisma.bookCopy.findUnique({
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

  if (!copy) return { ok: false, reason: "COPY_NOT_FOUND" };
  if (copy.status === "LOST") return { ok: false, reason: "COPY_MARKED_LOST" };

  const loan = copy.loans[0];
  if (!loan) return { ok: false, reason: "NO_ACTIVE_LOAN" };

  const daysLate = Math.max(0, calendarDayDiff(now, loan.dueDate));
  const fine = daysLate * FINE_PER_DAY;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.loan.updateMany({
        where: { id: loan.id, status: "ACTIVE" },
        data: {
          status: "RETURNED",
          returnedAt: now,
          returnedById: staffId,
        },
      });
      if (updated.count === 0) return { ok: false as const, reason: "NO_ACTIVE_LOAN" };

      if (fine > 0) {
        await tx.fine.create({
          data: {
            loanId: loan.id,
            type: "LATE",
            amount: fine,
          },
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

    if (!result.ok) return { ok: false, reason: result.reason };

    return {
      ok: true,
      member: { name: loan.user.name, nim: loan.user.nim },
      title: copy.book.title,
      code: copy.code,
      borrowedAt: loan.borrowedAt,
      dueDate: loan.dueDate,
      returnedAt: now,
      daysLate,
      fine,
      outcome: fine > 0 ? "late" : result.promoted ? "reserved" : "available",
      reservedFor: result.reservedFor,
    };
  } catch {
    return { ok: false, reason: "RETURN_FAILED" };
  }
}

export async function markLoanLost(
  staffId: string,
  loanId: string,
  note?: string,
): Promise<{ ok: true; fine: number } | { ok: false; reason: string }> {
  const loan = await prisma.loan.findFirst({
    where: { id: loanId },
    select: {
      id: true,
      status: true,
      copyId: true,
      copy: { select: { book: { select: { price: true } } } },
    },
  });

  if (!loan) return { ok: false, reason: "LOAN_NOT_FOUND" };
  if (loan.status !== "ACTIVE") return { ok: false, reason: "LOAN_NOT_ACTIVE" };

  const amount = loan.copy.book.price;
  const now = new Date();

  try {
    return await prisma.$transaction(async (tx) => {
      const updated = await tx.loan.updateMany({
        where: { id: loan.id, status: "ACTIVE" },
        data: {
          status: "LOST",
          lostAt: now,
          lostById: staffId,
        },
      });
      if (updated.count === 0) return { ok: false as const, reason: "LOAN_NOT_ACTIVE" };

      await tx.bookCopy.update({
        where: { id: loan.copyId },
        data: { status: "LOST" },
      });

      await tx.fine.create({
        data: {
          loanId: loan.id,
          type: "LOST",
          amount,
          note: note?.trim() ? note.trim() : null,
        },
      });

      return { ok: true as const, fine: amount };
    });
  } catch {
    return { ok: false, reason: "LOST_FAILED" };
  }
}
