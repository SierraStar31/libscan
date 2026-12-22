import { prisma } from "@/lib/db";
import { MAX_ACTIVE_LOANS, MAX_RENEWALS, FINE_PER_DAY } from "@/lib/constants";
import { calendarDayDiff } from "@/lib/format";

export type RenewBlockReason =
  | "BOOK_HAS_WAITING_RESERVATIONS"
  | "RENEWAL_LIMIT_REACHED"
  | "LOAN_OVERDUE"
  | "LOAN_NOT_ACTIVE";

export const renewBlockMessage: Record<RenewBlockReason, string> = {
  BOOK_HAS_WAITING_RESERVATIONS: "Ada anggota lain yang menunggu buku ini",
  RENEWAL_LIMIT_REACHED: "Perpanjangan sudah dipakai",
  LOAN_OVERDUE: "Sudah lewat jatuh tempo, kembalikan ke petugas",
  LOAN_NOT_ACTIVE: "Pinjaman ini sudah tidak aktif",
};

export async function getMyLoans(userId: string) {
  const now = new Date();

  const rows = await prisma.loan.findMany({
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

    let blockedReason: RenewBlockReason | null = null;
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

export async function getMyLoanSummary(userId: string) {
  const now = new Date();

  const [activeLoans, unpaidFines] = await Promise.all([
    prisma.loan.findMany({
      where: { userId, status: "ACTIVE" },
      select: { dueDate: true },
    }),
    prisma.fine.aggregate({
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

export async function getMyLoanHistory(userId: string) {
  return prisma.loan.findMany({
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

export async function getMyFines(userId: string) {
  return prisma.fine.findMany({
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

export async function getCopyPreview(userId: string, code: string) {
  const copy = await prisma.bookCopy.findUnique({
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
    prisma.loan.count({ where: { userId, status: "ACTIVE" } }),
    prisma.fine.findFirst({ where: { paid: false, loan: { userId } }, select: { id: true } }),
    prisma.loan.findFirst({
      where: { userId, status: "ACTIVE", dueDate: { lt: now } },
      select: { id: true },
    }),
    prisma.loan.findFirst({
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
