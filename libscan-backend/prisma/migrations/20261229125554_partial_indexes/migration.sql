-- Objek database yang tidak dapat dideklarasikan di schema Prisma.
-- SQLite mendukung CREATE UNIQUE INDEX ... WHERE ... .

-- Satu eksemplar hanya boleh punya satu pinjaman ACTIVE.
CREATE UNIQUE INDEX IF NOT EXISTS loan_one_active_per_copy
  ON "Loan" ("copyId")
  WHERE "status" = 'ACTIVE';

-- Satu reservasi aktif per anggota per judul.
CREATE UNIQUE INDEX IF NOT EXISTS reservation_one_active_per_user_book
  ON "Reservation" ("userId", "bookId")
  WHERE "status" IN ('WAITING', 'READY');
