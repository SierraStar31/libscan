import { prisma } from "@/lib/db";
import { FINE_PER_DAY } from "@/lib/constants";
import { calendarDayDiff } from "@/lib/format";

const TZ = process.env.APP_TIMEZONE ?? "Asia/Makassar";

function dayKey(value: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value);
}

export type Period = 7 | 30 | 90;

export async function getDashboard(period: Period, includeMembers: boolean) {
  const now = new Date();
  const since = new Date(now.getTime() - period * 86_400_000);
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date(startOfToday.getTime() + 86_400_000);
  const in24h = new Date(now.getTime() + 86_400_000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86_400_000);

  const [
    titleCount,
    copyGroups,
    activeLoans,
    overdue,
    dueToday,
    borrowedToday,
    returnedToday,
    unpaidFines,
    paidLast7Days,
    waiting,
    ready,
    readyExpiring,
    overdueList,
    dueTodayList,
    expiringList,
    rangeLoans,
    rangeReservations,
  ] = await Promise.all([
    prisma.book.count({ where: { deletedAt: null } }),
    prisma.bookCopy.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.loan.count({ where: { status: "ACTIVE" } }),
    prisma.loan.count({ where: { status: "ACTIVE", dueDate: { lt: now } } }),
    prisma.loan.count({
      where: { status: "ACTIVE", dueDate: { gte: startOfToday, lt: endOfToday } },
    }),
    prisma.loan.count({ where: { borrowedAt: { gte: startOfToday, lt: endOfToday } } }),
    prisma.loan.count({
      where: { status: "RETURNED", returnedAt: { gte: startOfToday, lt: endOfToday } },
    }),
    prisma.fine.aggregate({
      where: { paid: false },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.fine.aggregate({
      where: { paid: true, paidAt: { gte: sevenDaysAgo } },
      _sum: { amount: true },
    }),
    prisma.reservation.count({ where: { status: "WAITING" } }),
    prisma.reservation.count({ where: { status: "READY" } }),
    prisma.reservation.count({
      where: { status: "READY", expiresAt: { lt: in24h } },
    }),
    prisma.loan.findMany({
      where: { status: "ACTIVE", dueDate: { lt: now } },
      orderBy: { dueDate: "asc" },
      take: 5,
      select: {
        id: true,
        dueDate: true,
        user: { select: { name: true, nim: true } },
        copy: { select: { book: { select: { title: true } } } },
      },
    }),
    prisma.loan.findMany({
      where: { status: "ACTIVE", dueDate: { gte: startOfToday, lt: endOfToday } },
      take: 5,
      select: {
        id: true,
        user: { select: { name: true, nim: true } },
        copy: { select: { book: { select: { title: true } } } },
      },
    }),
    prisma.reservation.findMany({
      where: { status: "READY" },
      orderBy: { expiresAt: "asc" },
      take: 5,
      select: {
        id: true,
        expiresAt: true,
        book: { select: { title: true } },
      },
    }),
    prisma.loan.findMany({
      where: {
        OR: [
          { borrowedAt: { gte: since } },
          { status: "RETURNED", returnedAt: { gte: since } },
        ],
      },
      select: {
        borrowedAt: true,
        returnedAt: true,
        status: true,
        copy: { select: { bookId: true, book: { select: { title: true, author: true } } } },
      },
    }),
    prisma.reservation.groupBy({
      by: ["bookId"],
      where: { status: "WAITING" },
      _count: { _all: true },
      orderBy: { _count: { bookId: "desc" } },
      take: 5,
    }),
  ]);

  const copyCounts = { AVAILABLE: 0, BORROWED: 0, RESERVED: 0, LOST: 0 };
  for (const group of copyGroups) copyCounts[group.status] = group._count._all;
  const copiesInCirculation =
    copyCounts.AVAILABLE + copyCounts.BORROWED + copyCounts.RESERVED;

  const membersWithUnpaid = await prisma.fine.findMany({
    where: { paid: false },
    distinct: ["loanId"],
    select: { loan: { select: { userId: true } } },
  });
  const memberIds = new Set(membersWithUnpaid.map((item) => item.loan.userId));

  let members = null;
  if (includeMembers) {
    const [active, pending, inactive, newLast7Days] = await Promise.all([
      prisma.user.count({ where: { role: "MEMBER", status: "ACTIVE" } }),
      prisma.user.count({ where: { role: "MEMBER", status: "PENDING" } }),
      prisma.user.count({ where: { role: "MEMBER", status: "INACTIVE" } }),
      prisma.user.count({
        where: { role: "MEMBER", createdAt: { gte: sevenDaysAgo } },
      }),
    ]);
    members = { active, pending, inactive, newLast7Days };
  }

  const days = Array.from({ length: period }, (_, index) => {
    const date = new Date(now.getTime() - (period - 1 - index) * 86_400_000);
    return dayKey(date);
  });

  const borrowedByDay = new Map<string, number>();
  const returnedByDay = new Map<string, number>();
  const loanCountByBook = new Map<string, { title: string; author: string; count: number }>();

  for (const loan of rangeLoans) {
    const borrowedKey = dayKey(loan.borrowedAt);
    if (borrowedByDay.has(borrowedKey) || days.includes(borrowedKey)) {
      borrowedByDay.set(borrowedKey, (borrowedByDay.get(borrowedKey) ?? 0) + 1);
    }
    if (loan.returnedAt) {
      const returnedKey = dayKey(loan.returnedAt);
      if (days.includes(returnedKey)) {
        returnedByDay.set(returnedKey, (returnedByDay.get(returnedKey) ?? 0) + 1);
      }
    }

    const bookId = loan.copy.bookId;
    const current = loanCountByBook.get(bookId) ?? {
      title: loan.copy.book.title,
      author: loan.copy.book.author,
      count: 0,
    };
    current.count += 1;
    loanCountByBook.set(bookId, current);
  }

  const trend = days.map((day) => ({
    date: day,
    borrowed: borrowedByDay.get(day) ?? 0,
    returned: returnedByDay.get(day) ?? 0,
  }));

  const topBooks = Array.from(loanCountByBook.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const reservedBooks = await prisma.book.findMany({
    where: { id: { in: rangeReservations.map((item) => item.bookId) } },
    select: {
      id: true,
      title: true,
      _count: { select: { copies: true } },
    },
  });
  const reservedMap = new Map(reservedBooks.map((book) => [book.id, book]));
  const mostReserved = rangeReservations.map((item) => ({
    bookId: item.bookId,
    title: reservedMap.get(item.bookId)?.title ?? "Judul tidak ditemukan",
    waiting: item._count._all,
    copies: reservedMap.get(item.bookId)?._count.copies ?? 0,
  }));

  return {
    generatedAt: now,
    collection: {
      titles: titleCount,
      copiesInCirculation,
      available: copyCounts.AVAILABLE,
      borrowed: copyCounts.BORROWED,
      reserved: copyCounts.RESERVED,
      lost: copyCounts.LOST,
    },
    circulation: {
      activeLoans,
      overdue,
      dueToday,
      borrowedToday,
      returnedToday,
    },
    fines: {
      unpaidTotal: unpaidFines._sum.amount ?? 0,
      unpaidCount: unpaidFines._count._all,
      membersWithUnpaid: memberIds.size,
      paidLast7DaysTotal: paidLast7Days._sum.amount ?? 0,
    },
    reservations: { waiting, ready, readyExpiringIn24h: readyExpiring },
    members,
    attention: {
      overdue: overdueList.map((item) => ({
        id: item.id,
        member: item.user.name,
        nim: item.user.nim,
        title: item.copy.book.title,
        daysLate: Math.max(0, calendarDayDiff(now, item.dueDate)),
        estimatedFine: Math.max(0, calendarDayDiff(now, item.dueDate)) * FINE_PER_DAY,
      })),
      dueToday: dueTodayList.map((item) => ({
        id: item.id,
        member: item.user.name,
        nim: item.user.nim,
        title: item.copy.book.title,
      })),
      expiring: expiringList.map((item) => ({
        id: item.id,
        title: item.book.title,
        expiresAt: item.expiresAt,
      })),
    },
    trend,
    topBooks,
    mostReserved,
  };
}
