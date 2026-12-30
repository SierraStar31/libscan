import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { FINE_PER_DAY } from "../config/constants";
import { calendarDayDiff, dayKey, startOfDayInZone } from "../time";

export type Period = 7 | 30 | 90;

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(period: Period = 7, includeMembers = true) {
    const now = new Date();
    const since = new Date(now.getTime() - period * 86_400_000);
    const startOfToday = startOfDayInZone(now);
    const endOfToday = startOfDayInZone(now, 1);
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
      this.prisma.book.count({ where: { deletedAt: null } }),
      this.prisma.bookCopy.groupBy({ by: ["status"], _count: { _all: true } }),
      this.prisma.loan.count({ where: { status: "ACTIVE" } }),
      this.prisma.loan.count({ where: { status: "ACTIVE", dueDate: { lt: now } } }),
      this.prisma.loan.count({
        where: { status: "ACTIVE", dueDate: { gte: startOfToday, lt: endOfToday } },
      }),
      this.prisma.loan.count({
        where: { borrowedAt: { gte: startOfToday, lt: endOfToday } },
      }),
      this.prisma.loan.count({
        where: { status: "RETURNED", returnedAt: { gte: startOfToday, lt: endOfToday } },
      }),
      this.prisma.fine.aggregate({
        where: { paid: false },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      this.prisma.fine.aggregate({
        where: { paid: true, paidAt: { gte: sevenDaysAgo } },
        _sum: { amount: true },
      }),
      this.prisma.reservation.count({ where: { status: "WAITING" } }),
      this.prisma.reservation.count({ where: { status: "READY" } }),
      this.prisma.reservation.count({
        where: { status: "READY", expiresAt: { lt: in24h } },
      }),
      this.prisma.loan.findMany({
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
      this.prisma.loan.findMany({
        where: { status: "ACTIVE", dueDate: { gte: startOfToday, lt: endOfToday } },
        take: 5,
        select: {
          id: true,
          user: { select: { name: true, nim: true } },
          copy: { select: { book: { select: { title: true } } } },
        },
      }),
      this.prisma.reservation.findMany({
        where: { status: "READY" },
        orderBy: { expiresAt: "asc" },
        take: 5,
        select: { id: true, expiresAt: true, book: { select: { title: true } } },
      }),
      this.prisma.loan.findMany({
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
          copy: {
            select: { bookId: true, book: { select: { title: true, author: true } } },
          },
        },
      }),
      this.prisma.reservation.groupBy({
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

    const membersWithUnpaid = await this.prisma.fine.findMany({
      where: { paid: false },
      distinct: ["loanId"],
      select: { loan: { select: { userId: true } } },
    });
    const memberIds = new Set(membersWithUnpaid.map((item) => item.loan.userId));

    let members: {
      active: number;
      pending: number;
      inactive: number;
      newLast7Days: number;
    } | null = null;
    if (includeMembers) {
      const [active, pending, inactive, newLast7Days] = await Promise.all([
        this.prisma.user.count({ where: { role: "MEMBER", status: "ACTIVE" } }),
        this.prisma.user.count({ where: { role: "MEMBER", status: "PENDING" } }),
        this.prisma.user.count({ where: { role: "MEMBER", status: "INACTIVE" } }),
        this.prisma.user.count({
          where: { role: "MEMBER", createdAt: { gte: sevenDaysAgo } },
        }),
      ]);
      members = { active, pending, inactive, newLast7Days };
    }

    const days = Array.from({ length: period }, (_, index) =>
      dayKey(new Date(now.getTime() - (period - 1 - index) * 86_400_000)),
    );

    const borrowedByDay = new Map<string, number>();
    const returnedByDay = new Map<string, number>();
    const loanCountByBook = new Map<
      string,
      { title: string; author: string; count: number }
    >();

    for (const loan of rangeLoans) {
      const borrowedKey = dayKey(loan.borrowedAt);
      if (days.includes(borrowedKey)) {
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

    const reservedBooks = await this.prisma.book.findMany({
      where: { id: { in: rangeReservations.map((item) => item.bookId) } },
      select: { id: true, title: true, _count: { select: { copies: true } } },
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
      circulation: { activeLoans, overdue, dueToday, borrowedToday, returnedToday },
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
          estimatedFine:
            Math.max(0, calendarDayDiff(now, item.dueDate)) * FINE_PER_DAY,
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
}
