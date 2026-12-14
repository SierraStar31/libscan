import { prisma } from "@/lib/db";
import { calendarDayDiff } from "@/lib/format";
import { FINE_PER_DAY } from "@/lib/constants";

export type LoanFilter = {
  status?: "active" | "returned" | "lost";
  overdue?: boolean;
  q?: string;
  sort?: "due_asc" | "borrowed_desc" | "late_desc";
  page?: number;
  limit?: number;
};

export async function getLoanSummary() {
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86_400_000);

  const [active, overdue, dueToday, returnedLast7Days, lost] = await Promise.all([
    prisma.loan.count({ where: { status: "ACTIVE" } }),
    prisma.loan.count({ where: { status: "ACTIVE", dueDate: { lt: now } } }),
    prisma.loan.count({
      where: {
        status: "ACTIVE",
        dueDate: { gte: startOfToday, lt: new Date(startOfToday.getTime() + 86_400_000) },
      },
    }),
    prisma.loan.count({
      where: { status: "RETURNED", returnedAt: { gte: sevenDaysAgo } },
    }),
    prisma.loan.count({ where: { status: "LOST" } }),
  ]);

  return { active, overdue, dueToday, returnedLast7Days, lost };
}

export async function listLoans(filter: LoanFilter) {
  const page = Math.max(1, filter.page ?? 1);
  const limit = filter.limit ?? 20;
  const now = new Date();

  const where = {
    ...(filter.status === "active" ? { status: "ACTIVE" as const } : {}),
    ...(filter.status === "returned" ? { status: "RETURNED" as const } : {}),
    ...(filter.status === "lost" ? { status: "LOST" as const } : {}),
    ...(filter.overdue ? { status: "ACTIVE" as const, dueDate: { lt: now } } : {}),
    ...(filter.q
      ? {
          OR: [
            { user: { name: { contains: filter.q, mode: "insensitive" as const } } },
            { user: { nim: { startsWith: filter.q } } },
            { copy: { code: { contains: filter.q.toUpperCase() } } },
            {
              copy: {
                book: {
                  title: { contains: filter.q, mode: "insensitive" as const },
                },
              },
            },
          ],
        }
      : {}),
  };

  const orderBy =
    filter.sort === "borrowed_desc"
      ? { borrowedAt: "desc" as const }
      : filter.sort === "late_desc"
        ? { dueDate: "asc" as const }
        : { dueDate: "asc" as const };

  const [rows, total] = await Promise.all([
    prisma.loan.findMany({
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
    prisma.loan.count({ where }),
  ]);

  return {
    items: rows.map((row) => {
      const daysLate =
        row.status === "ACTIVE" ? Math.max(0, calendarDayDiff(now, row.dueDate)) : 0;
      return {
        ...row,
        daysLate,
        estimatedFine: daysLate * FINE_PER_DAY,
      };
    }),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getLoanDetail(id: string) {
  return prisma.loan.findUnique({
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
}

export async function getFineSummary() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 86_400_000);

  const [unpaid, members, paidLast7Days] = await Promise.all([
    prisma.fine.aggregate({
      where: { paid: false },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.fine.findMany({
      where: { paid: false },
      distinct: ["loanId"],
      select: { loan: { select: { userId: true } } },
    }),
    prisma.fine.aggregate({
      where: { paid: true, paidAt: { gte: sevenDaysAgo } },
      _sum: { amount: true },
    }),
  ]);

  const memberIds = new Set(members.map((item) => item.loan.userId));

  return {
    unpaidTotal: unpaid._sum.amount ?? 0,
    unpaidCount: unpaid._count._all,
    membersWithUnpaid: memberIds.size,
    paidLast7DaysTotal: paidLast7Days._sum.amount ?? 0,
  };
}

export async function listFines(filter: {
  paid?: "unpaid" | "paid" | "all";
  type?: "LATE" | "LOST";
  q?: string;
  page?: number;
  limit?: number;
}) {
  const page = Math.max(1, filter.page ?? 1);
  const limit = filter.limit ?? 20;
  const paidFilter =
    filter.paid === "paid" ? true : filter.paid === "unpaid" || !filter.paid ? false : undefined;

  const where = {
    ...(paidFilter === undefined ? {} : { paid: paidFilter }),
    ...(filter.type ? { type: filter.type } : {}),
    ...(filter.q
      ? {
          loan: {
            user: {
              OR: [
                { name: { contains: filter.q, mode: "insensitive" as const } },
                { nim: { startsWith: filter.q } },
              ],
            },
          },
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.fine.findMany({
      where,
      orderBy: [{ paid: "asc" }, { createdAt: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        type: true,
        amount: true,
        paid: true,
        paidAt: true,
        createdAt: true,
        note: true,
        paidBy: { select: { name: true } },
        loan: {
          select: {
            id: true,
            user: { select: { id: true, name: true, nim: true } },
            copy: { select: { book: { select: { title: true } } } },
          },
        },
      },
    }),
    prisma.fine.count({ where }),
  ]);

  return { items: rows, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

export async function listAdminBooks(filter: {
  q?: string;
  category?: string;
  includeHidden?: boolean;
  page?: number;
  limit?: number;
}) {
  const page = Math.max(1, filter.page ?? 1);
  const limit = filter.limit ?? 20;

  const where = {
    ...(filter.includeHidden ? {} : { deletedAt: null }),
    ...(filter.category ? { category: filter.category } : {}),
    ...(filter.q
      ? {
          OR: [
            { title: { contains: filter.q, mode: "insensitive" as const } },
            { author: { contains: filter.q, mode: "insensitive" as const } },
            { isbn: { contains: filter.q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.book.findMany({
      where,
      orderBy: { title: "asc" },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        title: true,
        author: true,
        category: true,
        price: true,
        deletedAt: true,
        copies: { select: { status: true } },
      },
    }),
    prisma.book.count({ where }),
  ]);

  return {
    items: rows.map((row) => {
      const counts = { AVAILABLE: 0, BORROWED: 0, RESERVED: 0, LOST: 0 };
      for (const copy of row.copies) counts[copy.status] += 1;
      return {
        id: row.id,
        title: row.title,
        author: row.author,
        category: row.category,
        price: row.price,
        hidden: Boolean(row.deletedAt),
        total: row.copies.length,
        ...counts,
      };
    }),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getAdminBookDetail(id: string) {
  const book = await prisma.book.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      author: true,
      category: true,
      isbn: true,
      price: true,
      deletedAt: true,
      copies: {
        orderBy: { code: "asc" },
        select: {
          id: true,
          code: true,
          status: true,
          qrPrintedAt: true,
          _count: { select: { loans: true } },
        },
      },
    },
  });

  if (!book) return null;

  return {
    ...book,
    hidden: Boolean(book.deletedAt),
  };
}

export async function listCategoriesAdmin() {
  const groups = await prisma.book.groupBy({
    by: ["category"],
    _count: { _all: true },
    orderBy: { category: "asc" },
  });
  return groups.map((group) => ({ category: group.category, count: group._count._all }));
}
