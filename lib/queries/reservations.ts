import { prisma } from "@/lib/db";
import { MAX_ACTIVE_RESERVATIONS } from "@/lib/constants";

export type ReservationBlockReason =
  | "BOOK_NOT_FOUND"
  | "COPY_AVAILABLE_NOW"
  | "NO_COPIES_IN_CIRCULATION"
  | "ALREADY_RESERVED"
  | "ALREADY_BORROWING_TITLE"
  | "RESERVATION_LIMIT_REACHED"
  | "HAS_UNPAID_FINE"
  | "HAS_OVERDUE_LOAN";

export const reservationBlockMessage: Record<ReservationBlockReason, string> = {
  BOOK_NOT_FOUND: "Judul tidak ditemukan",
  COPY_AVAILABLE_NOW: "Buku tersedia, pindai QR di rak",
  NO_COPIES_IN_CIRCULATION: "Belum ada eksemplar yang beredar",
  ALREADY_RESERVED: "Kamu sudah punya reservasi aktif untuk judul ini",
  ALREADY_BORROWING_TITLE: "Kamu sedang meminjam judul ini",
  RESERVATION_LIMIT_REACHED: `Batas ${MAX_ACTIVE_RESERVATIONS} reservasi aktif sudah tercapai`,
  HAS_UNPAID_FINE: "Masih ada denda belum lunas",
  HAS_OVERDUE_LOAN: "Ada pinjaman yang lewat jatuh tempo",
};

export async function getReservationEligibility(userId: string, bookId: string) {
  const now = new Date();

  const [book, availableCopy, circulatingCopy, activeReservation, borrowingTitle, activeCount, unpaidFine, overdueLoan] =
    await Promise.all([
      prisma.book.findFirst({
        where: { id: bookId, deletedAt: null },
        select: { id: true },
      }),
      prisma.bookCopy.findFirst({
        where: { bookId, status: "AVAILABLE" },
        select: { id: true },
      }),
      prisma.bookCopy.findFirst({
        where: { bookId, status: { in: ["BORROWED", "RESERVED"] } },
        select: { id: true },
      }),
      prisma.reservation.findFirst({
        where: { userId, bookId, status: { in: ["WAITING", "READY"] } },
        select: { id: true },
      }),
      prisma.loan.findFirst({
        where: {
          userId,
          status: "ACTIVE",
          copy: { bookId },
        },
        select: { id: true },
      }),
      prisma.reservation.count({
        where: { userId, status: { in: ["WAITING", "READY"] } },
      }),
      prisma.fine.findFirst({
        where: { paid: false, loan: { userId } },
        select: { id: true },
      }),
      prisma.loan.findFirst({
        where: { userId, status: "ACTIVE", dueDate: { lt: now } },
        select: { id: true },
      }),
    ]);

  let reason: ReservationBlockReason | null = null;

  if (!book) reason = "BOOK_NOT_FOUND";
  else if (availableCopy) reason = "COPY_AVAILABLE_NOW";
  else if (!circulatingCopy) reason = "NO_COPIES_IN_CIRCULATION";
  else if (activeReservation) reason = "ALREADY_RESERVED";
  else if (borrowingTitle) reason = "ALREADY_BORROWING_TITLE";
  else if (activeCount >= MAX_ACTIVE_RESERVATIONS) reason = "RESERVATION_LIMIT_REACHED";
  else if (unpaidFine) reason = "HAS_UNPAID_FINE";
  else if (overdueLoan) reason = "HAS_OVERDUE_LOAN";

  return { canReserve: reason === null, reason };
}

export async function listMyReservations(userId: string) {
  const rows = await prisma.reservation.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      status: true,
      createdAt: true,
      readyAt: true,
      expiresAt: true,
      cancelledAt: true,
      book: { select: { id: true, title: true, author: true } },
      copy: { select: { code: true } },
    },
  });

  const active = rows.filter((row) => row.status === "WAITING" || row.status === "READY");
  const history = rows.filter(
    (row) => row.status !== "WAITING" && row.status !== "READY",
  );

  const withPosition = await Promise.all(
    active.map(async (row) => {
      if (row.status !== "WAITING") return { ...row, position: null };
      const ahead = await prisma.reservation.count({
        where: {
          bookId: row.book.id,
          status: "WAITING",
          createdAt: { lt: row.createdAt },
        },
      });
      return { ...row, position: ahead + 1 };
    }),
  );

  return { active: withPosition, history };
}

export async function getReadyReservationBanner(userId: string) {
  return prisma.reservation.findFirst({
    where: { userId, status: "READY" },
    orderBy: { readyAt: "asc" },
    select: {
      id: true,
      expiresAt: true,
      book: { select: { title: true } },
      copy: { select: { code: true } },
    },
  });
}
