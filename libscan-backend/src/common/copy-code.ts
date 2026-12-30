/**
 * Kode eksemplar `BK-NNNNNN`.
 *
 * SQLite tidak punya sequence, jadi nomor diambil dari kode terakhir yang ada.
 * Pemanggil wajib berada di dalam `prisma.$transaction` agar dua pembuatan
 * eksemplar bersamaan tidak mendapat nomor yang sama.
 */
export function formatCopyCode(number: number): string {
  return `BK-${String(number).padStart(6, "0")}`;
}

/**
 * Nomor kode terbesar dari daftar kode yang ada. Dipisah dari I/O supaya bisa
 * diuji tanpa database.
 */
export function highestCopyNumber(existingCodes: string[]): number {
  return existingCodes.reduce((max, code) => {
    const match = /^BK-(\d+)$/.exec(code);
    return Math.max(max, match ? Number(match[1]) : 0);
  }, 0);
}
