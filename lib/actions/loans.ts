"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/guard";
import { MAX_ACTIVE_LOANS, MAX_RENEWALS } from "@/lib/constants";
import { isValidCopyCode } from "@/lib/copy-code";
import { getCopyPreview } from "@/lib/queries/loans";
import { borrowCopy, renewLoan } from "@/lib/services/loans";

export type BorrowState = {
  error?: string;
  suggestion?: "reserve" | "my-loans" | "pay-fine" | null;
  loan?: {
    id: string;
    title: string;
    code: string;
    borrowedAt: string;
    dueDate: string;
  };
  quota?: { active: number; max: number };
};

const blockedMessages: Record<
  string,
  { message: string; suggestion: BorrowState["suggestion"] }
> = {
  COPY_NOT_FOUND: { message: "Buku tidak ditemukan", suggestion: null },
  COPY_NOT_AVAILABLE: { message: "Buku ini sedang dipinjam", suggestion: "reserve" },
  COPY_RESERVED_FOR_OTHER: {
    message: "Eksemplar ini sedang ditahan untuk anggota lain",
    suggestion: null,
  },
  COPY_LOST: { message: "Eksemplar ini tercatat hilang", suggestion: null },
  BORROWED_BY_YOU: { message: "Buku ini sedang kamu pinjam", suggestion: "my-loans" },
  HAS_UNPAID_FINE: {
    message: "Masih ada denda belum lunas. Bayar denda ke petugas.",
    suggestion: "pay-fine",
  },
  HAS_OVERDUE_LOAN: {
    message: "Ada pinjaman yang lewat jatuh tempo. Kembalikan dulu.",
    suggestion: "my-loans",
  },
  LOAN_LIMIT_REACHED: {
    message: `Batas ${MAX_ACTIVE_LOANS} pinjaman aktif sudah tercapai`,
    suggestion: "my-loans",
  },
  ALREADY_BORROWING_TITLE: {
    message: "Kamu sedang meminjam judul yang sama",
    suggestion: "my-loans",
  },
};

export async function previewCopyAction(code: string) {
  const user = await requireUser();
  const normalized = code.trim().toUpperCase();
  if (!isValidCopyCode(normalized)) {
    return { ok: false as const, invalid: true as const };
  }
  const preview = await getCopyPreview(user.id, normalized);
  if (!preview.found) {
    return {
      ok: false as const,
      invalid: false as const,
      error: "Buku tidak ditemukan",
    };
  }
  return { ok: true as const, preview };
}

export async function borrowAction(
  _prev: BorrowState,
  formData: FormData,
): Promise<BorrowState> {
  const user = await requireUser();
  const code = String(formData.get("code") ?? "").trim().toUpperCase();

  if (!isValidCopyCode(code)) {
    return { error: "QR ini bukan kode buku perpustakaan" };
  }

  const result = await borrowCopy(user.id, code);

  if (!result.ok) {
    const blocked =
      blockedMessages[result.reason] ?? blockedMessages.COPY_NOT_AVAILABLE;
    return { error: blocked.message, suggestion: blocked.suggestion };
  }

  revalidatePath("/my-loans");
  revalidatePath("/books");
  revalidatePath("/my-reservations");

  return {
    loan: {
      id: result.loan.id,
      title: result.loan.title,
      code: result.loan.code,
      borrowedAt: result.loan.borrowedAt.toISOString(),
      dueDate: result.loan.dueDate.toISOString(),
    },
    quota: result.quota,
  };
}

export type RenewState = {
  error?: string;
  dueDate?: string;
  title?: string;
};

export async function renewLoanAction(
  _prev: RenewState,
  formData: FormData,
): Promise<RenewState> {
  const user = await requireUser();
  const loanId = String(formData.get("loanId") ?? "");

  const result = await renewLoan(user.id, loanId);

  if (!result.ok) {
    const messages: Record<string, string> = {
      LOAN_NOT_FOUND: "Pinjaman tidak ditemukan",
      LOAN_NOT_ACTIVE: "Pinjaman ini sudah tidak aktif",
      LOAN_OVERDUE: "Sudah lewat jatuh tempo, kembalikan ke petugas",
      RENEWAL_LIMIT_REACHED: `Perpanjangan hanya ${MAX_RENEWALS} kali`,
      BOOK_HAS_WAITING_RESERVATIONS: "Ada anggota lain yang menunggu buku ini",
      LOAN_CHANGED: "Pinjaman berubah, muat ulang halaman",
    };
    return { error: messages[result.reason] ?? "Perpanjangan gagal diproses" };
  }

  revalidatePath("/my-loans");

  return {
    dueDate: result.dueDate.toISOString(),
    title: result.title,
  };
}
