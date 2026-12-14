"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/guard";
import { markLoanLost, returnCopy } from "@/lib/services/returns";
import { payAllFines, payFine } from "@/lib/services/fines";

export type ReturnState = {
  error?: string;
  result?: {
    memberName: string;
    memberNim: string | null;
    title: string;
    code: string;
    dueDate: string;
    returnedAt: string;
    daysLate: number;
    fine: number;
    outcome: "late" | "reserved" | "available";
    reservedFor: string | null;
  };
};

export async function returnLoanAction(
  _prev: ReturnState,
  formData: FormData,
): Promise<ReturnState> {
  const user = await requireRole(["STAFF", "ADMIN"]);
  const code = String(formData.get("code") ?? "").trim().toUpperCase();

  if (!/^BK-\d{6}$/.test(code)) {
    return { error: "QR ini bukan kode buku perpustakaan" };
  }

  const result = await returnCopy(user.id, code);

  if (!result.ok) {
    const messages: Record<string, string> = {
      COPY_NOT_FOUND: "Buku tidak ditemukan",
      NO_ACTIVE_LOAN: "Buku ini tidak tercatat sedang dipinjam",
      COPY_MARKED_LOST: "Eksemplar ini sudah tercatat hilang",
      RETURN_FAILED: "Pengembalian gagal diproses",
    };
    return { error: messages[result.reason] ?? "Pengembalian gagal diproses" };
  }

  revalidatePath("/admin/return");
  revalidatePath("/admin/loans");
  revalidatePath("/admin/fines");
  revalidatePath("/admin/dashboard");

  return {
    result: {
      memberName: result.member.name,
      memberNim: result.member.nim,
      title: result.title,
      code: result.code,
      dueDate: result.dueDate.toISOString(),
      returnedAt: result.returnedAt.toISOString(),
      daysLate: result.daysLate,
      fine: result.fine,
      outcome: result.outcome,
      reservedFor: result.reservedFor,
    },
  };
}

export type MarkLostState = {
  error?: string;
  success?: string;
};

export async function markLostAction(
  _prev: MarkLostState,
  formData: FormData,
): Promise<MarkLostState> {
  const user = await requireRole(["STAFF", "ADMIN"]);
  const loanId = String(formData.get("loanId") ?? "");
  const note = String(formData.get("note") ?? "");
  const confirmed = formData.get("confirm") === "on";

  if (!confirmed) {
    return { error: "Centang pernyataan konfirmasi dulu" };
  }

  const result = await markLoanLost(user.id, loanId, note);

  if (!result.ok) {
    const messages: Record<string, string> = {
      LOAN_NOT_FOUND: "Pinjaman tidak ditemukan",
      LOAN_NOT_ACTIVE: "Pinjaman sudah tidak aktif",
      LOST_FAILED: "Gagal menandai buku hilang",
    };
    return { error: messages[result.reason] ?? "Gagal menandai buku hilang" };
  }

  revalidatePath("/admin/loans");
  revalidatePath("/admin/fines");
  revalidatePath("/admin/dashboard");

  return {
    success: `Buku ditandai hilang. Denda Rp${result.fine.toLocaleString("id-ID")} telah dibuat`,
  };
}

export type PayFineState = {
  error?: string;
  success?: string;
};

export async function payFineAction(
  _prev: PayFineState,
  formData: FormData,
): Promise<PayFineState> {
  const user = await requireRole(["STAFF", "ADMIN"]);
  const fineId = String(formData.get("fineId") ?? "");
  const note = String(formData.get("note") ?? "");

  const result = await payFine(user.id, fineId, note);

  if (!result.ok) {
    const messages: Record<string, string> = {
      FINE_NOT_FOUND: "Denda tidak ditemukan",
      FINE_ALREADY_PAID: "Denda ini sudah lunas",
      PAY_FAILED: "Pelunasan gagal diproses",
    };
    return { error: messages[result.reason] ?? "Pelunasan gagal diproses" };
  }

  revalidatePath("/admin/fines");
  revalidatePath("/admin/dashboard");

  return {
    success: result.canBorrow
      ? "Lunas. Anggota ini sekarang dapat meminjam"
      : `Masih ada kewajiban lain: ${result.remaining}`,
  };
}

export async function payAllFinesAction(formData: FormData) {
  const user = await requireRole(["STAFF", "ADMIN"]);
  const userId = String(formData.get("userId") ?? "");
  const note = String(formData.get("note") ?? "");

  const result = await payAllFines(user.id, userId, note);

  revalidatePath("/admin/fines");
  revalidatePath("/admin/dashboard");

  if (!result.ok) {
    redirect(`/admin/fines?error=${result.reason}`);
  }

  redirect(`/admin/fines?paid=${result.count}`);
}
