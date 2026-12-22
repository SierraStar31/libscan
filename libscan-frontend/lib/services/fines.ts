import { prisma } from "@/lib/db";

async function obligations(userId: string) {
  const now = new Date();
  const [unpaid, overdue] = await Promise.all([
    prisma.fine.aggregate({
      where: { paid: false, loan: { userId } },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.loan.count({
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

export async function payFine(
  staffId: string,
  fineId: string,
  note?: string,
): Promise<
  | { ok: true; canBorrow: boolean; remaining: string }
  | { ok: false; reason: string }
> {
  const fine = await prisma.fine.findUnique({
    where: { id: fineId },
    select: { id: true, paid: true, loan: { select: { userId: true } } },
  });

  if (!fine) return { ok: false, reason: "FINE_NOT_FOUND" };
  if (fine.paid) return { ok: false, reason: "FINE_ALREADY_PAID" };

  try {
    const updated = await prisma.fine.updateMany({
      where: { id: fine.id, paid: false },
      data: {
        paid: true,
        paidAt: new Date(),
        paidById: staffId,
        note: note?.trim() ? note.trim() : null,
      },
    });

    if (updated.count === 0) return { ok: false, reason: "FINE_ALREADY_PAID" };

    const status = await obligations(fine.loan.userId);
    return { ok: true, ...status };
  } catch {
    return { ok: false, reason: "PAY_FAILED" };
  }
}

export async function payAllFines(
  staffId: string,
  userId: string,
  note?: string,
): Promise<{ ok: true; count: number } | { ok: false; reason: string }> {
  const unpaid = await prisma.fine.findMany({
    where: { paid: false, loan: { userId } },
    select: { id: true },
  });

  if (unpaid.length === 0) return { ok: false, reason: "no-unpaid" };

  try {
    const updated = await prisma.fine.updateMany({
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
    return { ok: false, reason: "pay-failed" };
  }
}
