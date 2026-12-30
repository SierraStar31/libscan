/**
 * Pesan galat per kode alasan. Satu tempat untuk semua layanan yang
 * mengembalikan `{ ok: false, reason }` supaya tidak ada dua tabel yang
 * bisa berbeda isi.
 */
export const REASON_MESSAGE: Record<string, string> = {
  COPY_NOT_FOUND: "Eksemplar tidak ditemukan",
  COPY_LOST: "Eksemplar ditandai hilang",
  COPY_MARKED_LOST: "Eksemplar ditandai hilang",
  COPY_NOT_AVAILABLE: "Eksemplar tidak tersedia",
  COPY_RESERVED_FOR_OTHER: "Eksemplar ditahan untuk anggota lain",
  BORROWED_BY_YOU: "Kamu sedang meminjam eksemplar ini",
  HAS_UNPAID_FINE: "Masih ada denda belum lunas. Bayar denda ke petugas.",
  HAS_OVERDUE_LOAN: "Masih ada pinjaman terlambat. Kembalikan dulu.",
  LOAN_LIMIT_REACHED: "Batas pinjaman aktif sudah tercapai",
  ALREADY_BORROWING_TITLE: "Kamu sedang meminjam judul yang sama",
  LOAN_NOT_FOUND: "Pinjaman tidak ditemukan",
  LOAN_NOT_ACTIVE: "Pinjaman sudah tidak aktif",
  LOAN_OVERDUE: "Pinjaman sudah jatuh tempo",
  RENEWAL_LIMIT_REACHED: "Perpanjangan sudah mencapai batas",
  BOOK_HAS_WAITING_RESERVATIONS: "Ada anggota lain yang mengantre",
  LOAN_CHANGED: "Pinjaman berubah, coba lagi",
  NO_ACTIVE_LOAN: "Tidak ada pinjaman aktif",
  RETURN_FAILED: "Pengembalian gagal, coba lagi",
  BOOK_NOT_FOUND: "Judul tidak ditemukan",
  COPY_AVAILABLE_NOW: "Buku tersedia, pindai QR di rak",
  NO_COPIES_IN_CIRCULATION: "Belum ada eksemplar yang beredar",
  ALREADY_RESERVED: "Kamu sudah punya reservasi aktif untuk judul ini",
  RESERVATION_LIMIT_REACHED: "Batas reservasi aktif sudah tercapai",
};

export function reasonMessage(reason: string): string {
  return REASON_MESSAGE[reason] ?? "Permintaan tidak dapat diproses";
}
