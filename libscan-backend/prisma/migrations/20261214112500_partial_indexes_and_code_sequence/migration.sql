-- Objek database yang tidak dapat dideklarasikan di schema Prisma.
-- Sumber: .docs/ERD.mmd bagian "OBJEK DATABASE TAMBAHAN".

-- Sequence kode eksemplar (BK-000123).
CREATE SEQUENCE IF NOT EXISTS book_copy_code_seq START WITH 1;

CREATE OR REPLACE FUNCTION next_book_copy_code() RETURNS text AS $$
BEGIN
  RETURN 'BK-' || lpad(nextval('book_copy_code_seq')::text, 6, '0');
END;
$$ LANGUAGE plpgsql;

ALTER TABLE "BookCopy" ALTER COLUMN "code" SET DEFAULT next_book_copy_code();

-- Satu eksemplar hanya boleh punya satu pinjaman ACTIVE.
CREATE UNIQUE INDEX IF NOT EXISTS loan_one_active_per_copy
  ON "Loan" ("copyId")
  WHERE "status" = 'ACTIVE';

-- Satu reservasi aktif per anggota per judul.
CREATE UNIQUE INDEX IF NOT EXISTS reservation_one_active_per_user_book
  ON "Reservation" ("userId", "bookId")
  WHERE "status" IN ('WAITING', 'READY');
