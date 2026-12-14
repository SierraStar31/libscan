"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/guard";
import {
  getReservationEligibility,
  reservationBlockMessage,
} from "@/lib/queries/reservations";
import { promoteNextForCopy } from "@/lib/services/reservation-queue";

export type ReservationState = {
  error?: string;
};

export async function reserveBookAction(
  _prev: ReservationState,
  formData: FormData,
): Promise<ReservationState> {
  const user = await requireUser();
  const bookId = String(formData.get("bookId") ?? "");

  if (!bookId) return { error: "Judul tidak dikenali" };

  const { canReserve, reason } = await getReservationEligibility(user.id, bookId);
  if (!canReserve && reason) {
    return { error: reservationBlockMessage[reason] };
  }

  try {
    await prisma.reservation.create({
      data: { userId: user.id, bookId },
    });
  } catch {
    return { error: "Kamu sudah punya reservasi aktif untuk judul ini" };
  }

  revalidatePath("/my-reservations");
  revalidatePath(`/books/${bookId}`);
  redirect("/my-reservations?created=1");
}

export async function cancelReservationAction(formData: FormData) {
  const user = await requireUser();
  const reservationId = String(formData.get("reservationId") ?? "");

  const reservation = await prisma.reservation.findFirst({
    where: { id: reservationId, userId: user.id },
    select: {
      id: true,
      status: true,
      bookId: true,
      copyId: true,
    },
  });

  if (
    !reservation ||
    (reservation.status !== "WAITING" && reservation.status !== "READY")
  ) {
    redirect("/my-reservations?error=not-cancellable");
  }

  await prisma.$transaction(async (tx) => {
    const updated = await tx.reservation.updateMany({
      where: { id: reservation.id, status: reservation.status },
      data: { status: "CANCELLED", cancelledAt: new Date() },
    });

    if (updated.count === 0) return;

    if (reservation.status === "READY" && reservation.copyId) {
      await promoteNextForCopy(tx, reservation.bookId, reservation.copyId);
    }
  });

  revalidatePath("/my-reservations");
  revalidatePath("/books");
  redirect("/my-reservations?cancelled=1");
}
