import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { fail } from "../common/errors";

@Injectable()
export class FinesService {
  constructor(private readonly prisma: PrismaService) {}

  private async obligations(userId: string) {
    const now = new Date();
    const [unpaid, overdue] = await Promise.all([
      this.prisma.fine.aggregate({
        where: { paid: false, loan: { userId } },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      this.prisma.loan.count({
        where: { userId, status: "ACTIVE", dueDate: { lt: now } },
      }),
    ]);

    const parts: string[] = [];
    if (unpaid._count._all > 0) {
      parts.push(
        `denda belum lunas Rp${(unpaid._sum.amount ?? 0).toLocaleString("id-ID")}`,
      );
    }
    if (overdue > 0) parts.push(`${overdue} pinjaman terlambat`);

    return { canBorrow: parts.length === 0, remaining: parts.join(", ") };
  }

  async mine(userId: string) {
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

  async summary() {
    const sevenDaysAgo = new Date(Date.now() - 7 * 86_400_000);

    const [unpaid, members, paidLast7Days] = await Promise.all([
      this.prisma.fine.aggregate({
        where: { paid: false },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      this.prisma.fine.findMany({
        where: { paid: false },
        distinct: ["loanId"],
        select: { loan: { select: { userId: true } } },
      }),
      this.prisma.fine.aggregate({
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

  async list(filter: {
    paid?: string;
    type?: string;
    q?: string;
    page?: string;
    limit?: string;
  }) {
    const page = Math.max(1, Number(filter.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filter.limit) || 20));
    const paidFilter =
      filter.paid === "paid" ? true : filter.paid === "all" ? undefined : false;

    const where = {
      ...(paidFilter === undefined ? {} : { paid: paidFilter }),
      ...(filter.type ? { type: filter.type as "LATE" | "LOST" } : {}),
      ...(filter.q
        ? {
            loan: {
              user: {
                OR: [
                  { name: { contains: filter.q } },
                  { nim: { startsWith: filter.q } },
                ],
              },
            },
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.fine.findMany({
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
      this.prisma.fine.count({ where }),
    ]);

    return {
      data: rows,
      meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  async pay(staffId: string, fineId: string, note?: string) {
    const fine = await this.prisma.fine.findUnique({
      where: { id: fineId },
      select: { id: true, paid: true, loan: { select: { userId: true } } },
    });

    if (!fine) fail("NOT_FOUND", "Denda tidak ditemukan");
    if (fine.paid) fail("ALREADY_PAID", "Denda sudah lunas");

    try {
      const updated = await this.prisma.fine.updateMany({
        where: { id: fine.id, paid: false },
        data: {
          paid: true,
          paidAt: new Date(),
          paidById: staffId,
          note: note?.trim() ? note.trim() : null,
        },
      });

      if (updated.count === 0) fail("ALREADY_PAID", "Denda sudah lunas");

      const status = await this.obligations(fine.loan.userId);
      return { ok: true, ...status };
    } catch {
      fail("PAY_FAILED", "Pembayaran gagal, coba lagi");
    }
  }

  async payAll(staffId: string, userId: string, note?: string) {
    const unpaid = await this.prisma.fine.findMany({
      where: { paid: false, loan: { userId } },
      select: { id: true },
    });

    if (unpaid.length === 0) fail("NO_UNPAID", "Tidak ada denda yang belum lunas");

    try {
      const updated = await this.prisma.fine.updateMany({
        where: { id: { in: unpaid.map((item) => item.id) }, paid: false },
        data: {
          paid: true,
          paidAt: new Date(),
          paidById: staffId,
          note: note?.trim() ? note.trim() : null,
        },
      });

      return { ok: true, count: updated.count };
    } catch {
      fail("PAY_FAILED", "Pembayaran gagal, coba lagi");
    }
  }
}
