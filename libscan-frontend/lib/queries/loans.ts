import { serverJson } from "@/lib/api";

export type RenewBlockReason =
  | "BOOK_HAS_WAITING_RESERVATIONS"
  | "RENEWAL_LIMIT_REACHED"
  | "LOAN_OVERDUE"
  | "LOAN_NOT_ACTIVE";

export const renewBlockMessage: Record<RenewBlockReason, string> = {
  BOOK_HAS_WAITING_RESERVATIONS: "Ada anggota lain yang menunggu buku ini",
  RENEWAL_LIMIT_REACHED: "Perpanjangan sudah dipakai",
  LOAN_OVERDUE: "Sudah lewat jatuh tempo, kembalikan ke petugas",
  LOAN_NOT_ACTIVE: "Pinjaman ini sudah tidak aktif",
};

export type MyLoan = {
  id: string;
  code: string;
  bookId: string;
  title: string;
  author: string;
  borrowedAt: string;
  dueDate: string;
  renewCount: number;
  daysLeft: number;
  overdue: boolean;
  estimatedFine: number;
  canRenew: boolean;
  blockedReason: RenewBlockReason | null;
  waiting: number;
};

export async function getMyLoans(): Promise<MyLoan[]> {
  return (await serverJson<MyLoan[]>("/api/loans/me")) ?? [];
}

export async function getMyLoanSummary() {
  return (
    (await serverJson<{
      activeCount: number;
      maxActive: number;
      overdueCount: number;
      unpaidFineTotal: number;
      unpaidFineCount: number;
      blockedFromBorrowing: boolean;
    }>("/api/loans/me/summary")) ?? {
      activeCount: 0,
      maxActive: 0,
      overdueCount: 0,
      unpaidFineTotal: 0,
      unpaidFineCount: 0,
      blockedFromBorrowing: false,
    }
  );
}

export async function getMyLoanHistory() {
  return (
    (await serverJson<
      Array<{
        id: string;
        status: string;
        borrowedAt: string;
        returnedAt: string | null;
        lostAt: string | null;
        copy: { code: string; book: { title: string } };
        fine: { amount: number; paid: boolean; type: string } | null;
      }>
    >("/api/loans/me/history")) ?? []
  );
}

export async function getMyFines() {
  return (
    (await serverJson<
      Array<{
        id: string;
        type: string;
        amount: number;
        paid: boolean;
        paidAt: string | null;
        createdAt: string;
        loan: { copy: { book: { title: string } } };
      }>
    >("/api/loans/me/fines")) ?? []
  );
}

