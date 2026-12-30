import type { BadgeTone } from "@/components/ui/badge";

/** Label dan warna untuk `BookCopy.status`, dipakai halaman admin dan /scan. */
export const copyStatus: Record<string, { label: string; tone: BadgeTone }> = {
  AVAILABLE: { label: "Tersedia", tone: "success" },
  BORROWED: { label: "Sedang dipinjam", tone: "warning" },
  RESERVED: { label: "Ditahan", tone: "info" },
  LOST: { label: "Hilang", tone: "danger" },
};
