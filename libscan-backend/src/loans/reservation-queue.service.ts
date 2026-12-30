import type { Prisma } from "../generated/prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { RESERVATION_HOLD_DAYS } from "../config/constants";
import { endOfDayInZone } from "../time";

type Tx = Prisma.TransactionClient;

function holdDeadline() {
  return endOfDayInZone(new Date(), RESERVATION_HOLD_DAYS);
}

export async function promoteNextForCopy(
  tx: Tx,
  bookId: string,
  copyId: string,
): Promise<string | null> {
  const next = await tx.reservation.findFirst({
    where: { bookId, status: "WAITING" },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true },
  });

  if (!next) {
    await tx.bookCopy.updateMany({
      where: { id: copyId, status: { in: ["AVAILABLE", "RESERVED"] } },
      data: { status: "AVAILABLE" },
    });
    return null;
  }

  // Pembaruan bersyarat: hanya satu transaksi yang boleh memindahkan baris ini
  // dari WAITING ke READY, jadi dua pengembalian bersamaan tidak menawarkan
  // eksemplar yang sama dua kali.
  const claimed = await tx.reservation.updateMany({
    where: { id: next.id, status: "WAITING" },
    data: {
      status: "READY",
      copyId,
      readyAt: new Date(),
      expiresAt: holdDeadline(),
    },
  });
  if (claimed.count === 0) return null;

  await tx.bookCopy.updateMany({
    where: { id: copyId, status: "AVAILABLE" },
    data: { status: "RESERVED" },
  });

  return next.id;
}

export async function expireStaleReservations(prisma: PrismaService) {
  const stale = await prisma.reservation.findMany({
    where: { status: "READY", expiresAt: { lt: new Date() } },
    select: { id: true, bookId: true, copyId: true },
  });

  if (stale.length === 0) return 0;

  let expired = 0;
  for (const item of stale) {
    await prisma.$transaction(async (tx) => {
      const updated = await tx.reservation.updateMany({
        where: { id: item.id, status: "READY" },
        data: { status: "EXPIRED" },
      });
      if (updated.count === 0) return;
      expired += 1;
      if (item.copyId) {
        await promoteNextForCopy(tx, item.bookId, item.copyId);
      }
    });
  }

  return expired;
}
