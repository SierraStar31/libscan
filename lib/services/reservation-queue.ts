import type { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/db";
import { RESERVATION_HOLD_DAYS } from "@/lib/constants";

type Tx = Prisma.TransactionClient;

function holdDeadline() {
  return new Date(Date.now() + RESERVATION_HOLD_DAYS * 86_400_000);
}

export async function promoteNextForCopy(
  tx: Tx,
  bookId: string,
  copyId: string,
): Promise<string | null> {
  const next = await tx.reservation.findFirst({
    where: { bookId, status: "WAITING" },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });

  if (!next) {
    await tx.bookCopy.update({
      where: { id: copyId },
      data: { status: "AVAILABLE" },
    });
    return null;
  }

  await tx.reservation.update({
    where: { id: next.id },
    data: {
      status: "READY",
      copyId,
      readyAt: new Date(),
      expiresAt: holdDeadline(),
    },
  });
  await tx.bookCopy.update({
    where: { id: copyId },
    data: { status: "RESERVED" },
  });

  return next.id;
}

export async function expireStaleReservations() {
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
