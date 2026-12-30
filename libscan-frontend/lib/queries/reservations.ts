import { serverJson } from "@/lib/api";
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

export async function getReservationEligibility(_userId: string, bookId: string) {
  const result = await serverJson<{
    canReserve: boolean;
    reason: ReservationBlockReason | null;
  }>(`/api/reservations/eligibility/${bookId}`);
  return result ?? { canReserve: false, reason: "BOOK_NOT_FOUND" as const };
}

export async function listMyReservations() {
  const result = await serverJson<{
    active: Array<{
      id: string;
      status: string;
      createdAt: string;
      readyAt: string | null;
      expiresAt: string | null;
      cancelledAt: string | null;
      position: number | null;
      book: { id: string; title: string; author: string };
      copy: { code: string } | null;
    }>;
    history: Array<{
      id: string;
      status: string;
      createdAt: string;
      readyAt: string | null;
      expiresAt: string | null;
      cancelledAt: string | null;
      book: { id: string; title: string; author: string };
      copy: { code: string } | null;
    }>;
  }>("/api/reservations/me");

  return result ?? { active: [], history: [] };
}

export async function getReadyReservationBanner() {
  return serverJson<{
    id: string;
    expiresAt: string | null;
    book: { title: string };
    copy: { code: string } | null;
  } | null>("/api/reservations/me/ready");
}
