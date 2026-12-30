# Design Tabel — LibScan (SQLite + Prisma)

Dokumen ini menurunkan skema database dari `documents/erd/erd.mmd` ke bentuk tabel
**SQLite** yang dijalankan lewat Prisma. Sumber acuan tetap ERD; dokumen ini
mencatat pemetaan tipe, constraint, index, dan objek tambahan yang di SQLite
berbeda dari PostgreSQL.

**Lokasi database:** `documents/be-library/dev.db` — diatur lewat
`DATABASE_URL="file:../documents/be-library/dev.db"` di `libscan-backend/.env`
(path relatif dari folder `libscan-backend`). Backend membaca dan menulis file
ini; `prisma/schema.prisma` + `prisma/migrations/` tetap di `libscan-backend`.

## 1. Catatan pemetaan ERD -> SQLite

| ERD (PostgreSQL) | SQLite + Prisma |
|---|---|
| `uuid` | `TEXT` — Prisma `String @id @default(uuid())`. Tidak ada tipe UUID native; `@db.Uuid` dihapus. |
| `datetime` | `TEXT` ISO-8601 (Prisma `DateTime`). Waktu disimpan UTC. |
| `boolean` | `INTEGER` 0/1 (Prisma `Boolean`). |
| `enum` | `TEXT` dengan nilai terbatas (Prisma `enum` tetap dideklarasikan; disimpan sebagai TEXT). |
| `int` | `INTEGER` (Prisma `Int`). Uang = bilangan bulat rupiah. |
| `string` | `TEXT` (Prisma `String`). |
| Sequence `book_copy_code_seq` | **Tidak ada sequence di SQLite.** Kode `BK-NNNNNN` diisi di service dalam `prisma.$transaction` (nomor terakhir dari `MAX(CAST(substr(code,4) AS INTEGER))`, lalu pad 6 digit). |
| `unique ... WHERE ...` (partial index) | **Didukung SQLite** — tetap ditulis manual di migrasi (`CREATE UNIQUE INDEX ... WHERE ...`). |
| `DEFAULT next_book_copy_code()` | Dihapus; `BookCopy.code` tanpa default DB, diisi aplikasi. |

## 2. Tabel

### 2.1 `User`

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | TEXT | PK, default uuid | |
| `nim` | TEXT | UNIQUE, nullable | Kosong untuk STAFF dan ADMIN |
| `email` | TEXT | UNIQUE, NOT NULL | |
| `name` | TEXT | NOT NULL | |
| `password` | TEXT | NOT NULL | Hash bcrypt |
| `role` | TEXT | NOT NULL, default `MEMBER` | Enum `Role` |
| `status` | TEXT | NOT NULL, default `PENDING` | Enum `UserStatus` |
| `emailVerifiedAt` | DATETIME | nullable | |
| `passwordChangedAt` | DATETIME | nullable | Dipakai menolak sesi lama |
| `createdAt` | DATETIME | NOT NULL, default now | |
| `updatedAt` | DATETIME | NOT NULL | |

Index: `(role, status)`, `(name)`.

### 2.2 `VerificationToken`

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | TEXT | PK, default uuid | |
| `userId` | TEXT | FK -> User.id, NOT NULL | ON DELETE CASCADE |
| `type` | TEXT | NOT NULL | Enum `TokenType` |
| `tokenHash` | TEXT | UNIQUE, NOT NULL | SHA-256 |
| `expiresAt` | DATETIME | NOT NULL | |
| `usedAt` | DATETIME | nullable | |
| `createdAt` | DATETIME | NOT NULL, default now | |

Index: `(userId, type)`, `(expiresAt)`.

### 2.3 `Book`

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | TEXT | PK, default uuid | |
| `title` | TEXT | NOT NULL | |
| `author` | TEXT | NOT NULL | |
| `category` | TEXT | NOT NULL | |
| `isbn` | TEXT | nullable | |
| `price` | INTEGER | NOT NULL | Rupiah |
| `deletedAt` | DATETIME | nullable | Soft delete |
| `createdAt` | DATETIME | NOT NULL, default now | |
| `updatedAt` | DATETIME | NOT NULL | |

Index: `(deletedAt)`, `(category)`, `(title)`, `(author)`.

### 2.4 `BookCopy`

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | TEXT | PK, default uuid | |
| `bookId` | TEXT | FK -> Book.id, NOT NULL | |
| `code` | TEXT | UNIQUE, NOT NULL | `BK-NNNNNN`, diisi aplikasi (lihat §1) |
| `status` | TEXT | NOT NULL, default `AVAILABLE` | Enum `CopyStatus` |
| `qrPrintedAt` | DATETIME | nullable | |
| `createdAt` | DATETIME | NOT NULL, default now | |

Index: `(bookId, status)`, `(status)`.

### 2.5 `Loan`

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | TEXT | PK, default uuid | |
| `userId` | TEXT | FK -> User.id, NOT NULL | Anggota peminjam |
| `copyId` | TEXT | FK -> BookCopy.id, NOT NULL | |
| `status` | TEXT | NOT NULL | Enum `LoanStatus` |
| `borrowedAt` | DATETIME | NOT NULL | |
| `dueDate` | DATETIME | NOT NULL | |
| `renewCount` | INTEGER | NOT NULL, default 0 | |
| `returnedAt` | DATETIME | nullable | |
| `returnedById` | TEXT | FK -> User.id, nullable | Petugas pengonfirmasi |
| `lostAt` | DATETIME | nullable | |
| `lostById` | TEXT | FK -> User.id, nullable | Petugas penanda hilang |
| `lostNote` | TEXT | nullable | Catatan tambahan (tidak di ERD) |

Index: `(status)`, `(status, dueDate)`, `(status, borrowedAt)`, `(userId, status)`.

### 2.6 `Fine`

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | TEXT | PK, default uuid | |
| `loanId` | TEXT | FK -> Loan.id, UNIQUE, NOT NULL | Satu pinjaman satu denda |
| `type` | TEXT | NOT NULL | Enum `FineType` |
| `amount` | INTEGER | NOT NULL | Rupiah |
| `paid` | BOOLEAN | NOT NULL, default false | |
| `paidAt` | DATETIME | nullable | |
| `paidById` | TEXT | FK -> User.id, nullable | |
| `note` | TEXT | nullable | |
| `createdAt` | DATETIME | NOT NULL, default now | |

Index: `(paid, createdAt)`, `(type)`.

### 2.7 `Reservation`

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| `id` | TEXT | PK, default uuid | |
| `userId` | TEXT | FK -> User.id, NOT NULL | |
| `bookId` | TEXT | FK -> Book.id, NOT NULL | |
| `copyId` | TEXT | FK -> BookCopy.id, nullable | Eksemplar yang ditahan |
| `status` | TEXT | NOT NULL, default `WAITING` | Enum `ReservationStatus` |
| `createdAt` | DATETIME | NOT NULL, default now | |
| `readyAt` | DATETIME | nullable | |
| `expiresAt` | DATETIME | nullable | |
| `cancelledAt` | DATETIME | nullable | |

Index: `(bookId, status, createdAt)`, `(userId, status)`, `(status, expiresAt)`.

## 3. Enum

| Enum | Nilai |
|---|---|
| `Role` | `MEMBER`, `STAFF`, `ADMIN` |
| `UserStatus` | `PENDING`, `ACTIVE`, `INACTIVE` |
| `TokenType` | `VERIFY_EMAIL`, `RESET_PASSWORD` |
| `CopyStatus` | `AVAILABLE`, `BORROWED`, `RESERVED`, `LOST` |
| `LoanStatus` | `ACTIVE`, `RETURNED`, `LOST` (terlambat tidak disimpan: `ACTIVE` + `dueDate < now`) |
| `FineType` | `LATE`, `LOST` |
| `ReservationStatus` | `WAITING`, `READY`, `FULFILLED`, `EXPIRED`, `CANCELLED` |

## 4. Objek database tambahan (migrasi SQL)

Ditulis manual di migrasi karena tidak bisa dideklarasikan di `schema.prisma`:

```sql
-- Satu eksemplar hanya boleh punya satu pinjaman ACTIVE.
CREATE UNIQUE INDEX IF NOT EXISTS loan_one_active_per_copy
  ON "Loan" ("copyId")
  WHERE "status" = 'ACTIVE';

-- Satu reservasi aktif per anggota per judul.
CREATE UNIQUE INDEX IF NOT EXISTS reservation_one_active_per_user_book
  ON "Reservation" ("userId", "bookId")
  WHERE "status" IN ('WAITING', 'READY');
```

Sequence `book_copy_code_seq` dari ERD **tidak dibuat** di SQLite. Pengganti:

- `BookCopy.code` diisi di service saat eksemplar dibuat.
- Ambil nomor terakhir: `SELECT MAX(CAST(substr(code, 4) AS INTEGER)) FROM "BookCopy"`.
- Format `BK-` + nomor di-pad 6 digit (`BK-000001`).
- Seluruhnya di dalam `prisma.$transaction` agar dua pembuatan bersamaan tidak bentrok.

## 5. Relasi ringkas

| Relasi | Kunci |
|---|---|
| User 1—N VerificationToken | `VerificationToken.userId` |
| User 1—N Loan (peminjam) | `Loan.userId` |
| User 1—N Loan (petugas kembali) | `Loan.returnedById` |
| User 1—N Loan (petugas hilang) | `Loan.lostById` |
| User 1—N Fine (pembayar) | `Fine.paidById` |
| User 1—N Reservation | `Reservation.userId` |
| Book 1—N BookCopy | `BookCopy.bookId` |
| Book 1—N Reservation | `Reservation.bookId` |
| BookCopy 1—N Loan | `Loan.copyId` |
| BookCopy 1—N Reservation | `Reservation.copyId` |
| Loan 1—1 Fine | `Fine.loanId` (UNIQUE) |
