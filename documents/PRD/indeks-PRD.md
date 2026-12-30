# Indeks PRD dan Konvensi Bersama

**Sistem Peminjaman Buku Mandiri dengan QR Code** (Next.js, NestJS, Prisma, PostgreSQL)
Versi 0.1, 14 Desember 2026. Penanggung jawab: [isi nama penanggung jawab].

Dokumen ini adalah pengantar untuk 17 PRD. Isinya: daftar PRD dan pemetaannya ke fitur dan proses, konvensi yang berlaku di semua PRD, ringkasan data bersama, urutan pengerjaan yang disarankan, dan **daftar perubahan yang perlu masuk ke dokumen lain** (Business Process, BPMN, ERD, UI Design).

## 1. Daftar PRD

| PRD | Fitur | Proses (BPMN) | Halaman utama | Endpoint utama |
|---|---|---|---|---|
| PRD-001 | F-01 Registrasi dan verifikasi email | P-01 | `/register`, `/verify` | `POST /auth/register`, `/auth/verify-email`, `/auth/resend-verification` |
| PRD-002 | F-02 Login dan kontrol akses | P-02 | `/login` | `POST /auth/login`, `GET /auth/me` |
| PRD-003 | F-03 Katalog buku | pendukung | `/books`, `/books/[id]` | `GET /books`, `/books/:id`, `/books/categories` |
| PRD-004 | F-04 Peminjaman mandiri | P-04 | `/scan` | `GET /copies/:code`, `POST /loans/borrow` |
| PRD-005 | F-05 Pengembalian | P-05 | `/admin/return` | `POST /loans/return` |
| PRD-006 | F-06 Perpanjangan | P-06 | `/my-loans` | `POST /loans/:id/renew` |
| PRD-007 | F-07 Pinjaman dan denda saya | pendukung | `/my-loans` | `GET /loans/me`, `/loans/me/summary`, `/fines/me` |
| PRD-008 | F-08 Reservasi buku | P-07, P-10 | `/my-reservations` | `POST /reservations`, `GET /reservations/me`, `DELETE /reservations/:id` |
| PRD-009 | F-09 Pengingat ke kalender | P-09 | `/my-loans` | (tanpa endpoint; tombol membuka aplikasi kalender bawaan perangkat) |
| PRD-010 | F-10 Manajemen koleksi | P-03 | `/admin/books`, `/admin/books/[id]` | `/admin/books*`, `/admin/copies/:id` |
| PRD-011 | F-11 QR eksemplar | P-03 | `/admin/qr-print` | `/qr/:code`, `/admin/copies`, `/admin/copies/mark-printed` |
| PRD-012 | F-12 Pantau pinjaman | pendukung | `/admin/loans` | `GET /loans`, `/loans/summary`, `/loans/:id` |
| PRD-013 | F-13 Kelola denda | P-08 | `/admin/fines` | `GET /fines`, `POST /fines/:id/pay`, `POST /fines/user/:userId/pay-all` |
| PRD-014 | F-14 Penanganan buku hilang | P-12 | `/admin/loans` (tombol) | `POST /loans/:id/mark-lost` |
| PRD-015 | F-15 Dashboard | pendukung | `/admin/dashboard` | `/admin/dashboard/*` |
| PRD-016 | F-16 Kelola akun dan peran | P-11 | `/admin/users` | `/admin/users*` |
| PRD-017 | F-17 Lupa password (baru) | P-13 (baru) | `/forgot-password`, `/reset-password` | `POST /auth/forgot-password`, `/auth/validate-reset-token`, `/auth/reset-password` |

Nomor PRD mengikuti nomor fitur (PRD-004 untuk F-04, dan seterusnya). Nomor FR, BR, NFR, AC, TC, dan K **berlaku lokal di tiap PRD**; rujukan antar PRD selalu menyebut nomor PRD-nya (misalnya "BR-5 PRD-004").

## 2. Struktur Tiap PRD

Setiap PRD memiliki 22 bagian dengan urutan sama: Informasi dokumen; Ringkasan; Latar belakang dan masalah; Tujuan (G); Scope; Pengguna dan hak akses; User story (US); Kebutuhan fungsional (FR); Aturan bisnis (BR); Alur; Data dan API; Tampilan; Kasus tidak normal; Kebutuhan non-fungsional (NFR); Keamanan dan privasi; Pemantauan dan logging; Strategi pengujian dan test case (TC); Acceptance criteria (AC); Definition of Done; Dependensi dan asumsi; Risiko dan rilis; Keputusan dan pertanyaan terbuka (K). Keterkaitan: US ke FR, FR dan BR ke AC, AC ke TC.

## 3. Konvensi Bersama

**Arsitektur dan sesi** (diputuskan di PRD-002)
- Browser memanggil Next.js lewat `/api/...`; Next.js meneruskan ke NestJS dengan `Authorization: Bearer <token>` yang diambil dari cookie `httpOnly`. Token tidak pernah disimpan di `localStorage`.
- Token JWT berlaku 8 jam. Peran dan status akun selalu dibaca dari database pada setiap permintaan.

**Peran dan akses**: `MEMBER`, `STAFF`, `ADMIN`. Matriks akses lengkap ada di PRD-002 bagian 6. Setiap endpoint menuliskan perannya secara eksplisit.

**Format galat** (seluruh endpoint)
```json
{ "statusCode": 409, "code": "COPY_NOT_AVAILABLE", "message": "Eksemplar tidak tersedia" }
```
`errors` berisi objek `{ "namaKolom": "pesan" }` untuk galat validasi (400); tidak ada pada galat lain. Pesan selalu berbahasa Indonesia.

**Paginasi**: parameter `page` (mulai 1) dan `limit`; respons `{ "data": [...], "meta": { "page", "limit", "total", "totalPages" } }`.

**Identitas**: ID berupa UUID. Identitas pengguna selalu dari token, tidak pernah dari isi permintaan. Data milik orang lain dijawab 404.

**Waktu**: semua waktu disimpan dalam UTC. Perhitungan tanggal (jatuh tempo, hari terlambat, tren) memakai zona waktu kampus dari `APP_TIMEZONE` (nilai awal `Asia/Makassar`, WITA; perlu dikonfirmasi). Jatuh tempo = pukul 23.59.59 pada hari ke-7 zona kampus.

**Uang**: bilangan bulat rupiah; ditampilkan sebagai `Rp1.000`.

**Konkurensi**: perubahan status memakai pembaruan bersyarat (`updateMany` dengan syarat status), transaksi singkat, dan indeks unik di database. Tidak ada pengiriman ulang otomatis dari klien.

**Pembatasan laju**: `@nestjs/throttler` pada endpoint publik dan endpoint sensitif; nilai tiap endpoint tertulis di NFR masing-masing PRD.

**Konfigurasi bersama** (variabel lingkungan atau `@nestjs/config`)

| Variabel | Nilai awal | Dipakai di |
|---|---|---|
| `LOAN_DAYS` | 7 | PRD-004 |
| `MAX_ACTIVE_LOANS` | 3 | PRD-004 |
| `MAX_RENEWALS` | 1 | PRD-006 |
| `RENEW_DAYS` | 7 | PRD-006 |
| `FINE_PER_DAY` | 1000 | PRD-005 |
| `RESERVATION_HOLD_DAYS` | 2 | PRD-005, PRD-008 |
| `MAX_ACTIVE_RESERVATIONS` | 2 | PRD-008 |
| `APP_TIMEZONE` | `Asia/Makassar` | PRD-004, 005, 007, 009, 012, 015 |
| `ALLOWED_EMAIL_DOMAIN` | `students.universitasmulia.ac.id` | PRD-001 |
| `APP_URL`, `API_BASE_URL` | alamat aplikasi dan API | PRD-001, 002, 017 |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | rahasia dan 8 jam | PRD-002 |
| `VERIFICATION_TOKEN_TTL_HOURS` | 24 | PRD-001 |
| `RESET_TOKEN_TTL_MINUTES` | 60 | PRD-017 |
| `SMTP_*`, `MAIL_FROM` | dari penyedia SMTP | PRD-001, 017 |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_NAME` | untuk admin pertama | PRD-016 |

## 4. Data Bersama (Ringkasan untuk ERD)

| Model | Kolom utama | Didefinisikan di |
|---|---|---|
| `User` | id, nim (unik, kosong untuk petugas dan admin), email (unik), name, password (hash), role, status, emailVerifiedAt, passwordChangedAt, createdAt, updatedAt | PRD-001, PRD-002 |
| `VerificationToken` | id, userId, type (`VERIFY_EMAIL`, `RESET_PASSWORD`), tokenHash (unik), expiresAt, usedAt, createdAt | PRD-001, PRD-017 |
| `Book` | id, title, author, category, isbn?, price, deletedAt?, createdAt, updatedAt | PRD-003, PRD-010 |
| `BookCopy` | id, code (unik, `BK-NNNNNN`), status (`AVAILABLE`, `BORROWED`, `RESERVED`, `LOST`), bookId, qrPrintedAt?, createdAt | PRD-004, PRD-011 |
| `Loan` | id, userId, copyId, borrowedAt, dueDate, returnedAt?, returnedById?, lostAt?, lostById?, renewCount, status (`ACTIVE`, `RETURNED`, `LOST`) | PRD-004, PRD-005, PRD-014 |
| `Fine` | id, type (`LATE`, `LOST`), amount, paid, paidAt?, paidById?, note?, loanId (unik), createdAt | PRD-005, PRD-013 |
| `Reservation` | id, userId, bookId, copyId?, status (`WAITING`, `READY`, `FULFILLED`, `EXPIRED`, `CANCELLED`), createdAt, readyAt?, expiresAt?, cancelledAt? | PRD-008 |

**Relasi:** `User` 1:N `Loan`, `Reservation`, `VerificationToken`; `Book` 1:N `BookCopy`, `Reservation`; `BookCopy` 1:N `Loan`; `Loan` 1:0..1 `Fine`; `User` (petugas) direferensikan oleh `Loan.returnedById`, `Loan.lostById`, `Fine.paidById`.

**Objek database di luar model Prisma** (dibuat lewat migrasi SQL)
- Indeks unik parsial `loan_one_active_per_copy` pada `Loan(copyId)` di mana `status = 'ACTIVE'`.
- Indeks unik parsial `reservation_one_active_per_user_book` pada `Reservation(userId, bookId)` di mana `status IN ('WAITING','READY')`.
- Sequence `book_copy_code_seq` untuk kode eksemplar.

**Status "terlambat" tidak disimpan**; pinjaman terlambat adalah pinjaman `ACTIVE` dengan `dueDate` sebelum sekarang.

**Layanan bersama:** `ReservationQueueService.promoteNext(bookId, copyId)` dipanggil dari pengembalian (PRD-005), pembatalan dan penghangusan reservasi (PRD-008), dan penambahan eksemplar (PRD-010).

## 5. Urutan Pengerjaan yang Disarankan

| Tahap | PRD | Isi |
|---|---|---|
| 1 | PRD-002, PRD-001, bagian seed admin PRD-016 | Fondasi: sesi, guard peran, pendaftaran, admin pertama |
| 2 | PRD-010, PRD-011, PRD-003 | Koleksi: judul, eksemplar, QR, katalog |
| 3 | PRD-004, PRD-005, PRD-006, PRD-007 | Inti sirkulasi: pinjam, kembali, perpanjang, halaman pinjaman saya |
| 4 | PRD-013, PRD-014, PRD-012 | Denda, buku hilang, pantau pinjaman |
| 5 | PRD-008, PRD-009, PRD-017 | Reservasi, pengingat kalender, lupa password |
| 6 | PRD-015, sisa PRD-016 | Dashboard dan kelola akun |

Tahap 1 sampai 3 menghasilkan aplikasi yang sudah dapat dipakai meminjam dan mengembalikan buku. Reservasi dan pengingat kalender dikerjakan setelah inti stabil.

## 6. Perubahan yang Perlu Masuk ke Dokumen Lain

### 6.1 Business Process dan BPMN

| # | Perubahan | Sumber |
|---|---|---|
| 1 | **Proses baru P-13 Lupa Password** (permintaan reset, token 1 jam, penggantian password, email pemberitahuan); tambahkan ke peta proses, tabel keterkaitan, dan diagram makro P-00; fitur F-17 | PRD-017 |
| 2 | **P-02 Login:** tautan "Lupa password?"; status akun baru diungkap setelah password benar; pembatasan percobaan | PRD-002 |
| 3 | **P-01 Registrasi:** email wajib `NIM@students.universitasmulia.ac.id`; pendaftaran ulang akun `PENDING` memperbarui akun yang sama; verifikasi lewat `POST` dari halaman web; batas kirim ulang 3 per jam dan jeda 60 detik | PRD-001 |
| 4 | **P-04 Peminjaman:** tambah langkah pratinjau dan konfirmasi "Pinjam" sebelum pinjaman dicatat; aturan tambahan: satu judul hanya satu eksemplar per anggota | PRD-004 |
| 5 | **P-05 Pengembalian:** hari terlambat dihitung dengan hari kalender zona kampus; tambah petugas pengonfirmasi dicatat; antrean maju lewat layanan bersama | PRD-005 |
| 6 | **P-07 Reservasi:** syarat tambahan: anggota dengan denda belum lunas atau pinjaman terlambat tidak boleh mereservasi; reservasi `READY` kembali `WAITING` bila eksemplarnya hilang; eksemplar baru melayani antrean | PRD-008, PRD-010, PRD-014 |
| 7 | **P-10 Penghangusan reservasi:** berjalan setiap 15 menit, bukan harian | PRD-008 |
| 8 | **P-11 Kelola akun:** admin tidak dapat mengubah diri sendiri; admin aktif terakhir dilindungi; akun `PENDING` tidak dapat diaktifkan admin; ada seed admin pertama | PRD-016 |
| 9 | **P-12 Buku hilang:** tambah kotak centang konfirmasi, pencatatan petugas dan waktu | PRD-014 |
| 10 | **Aturan bisnis baru** pada daftar aturan: (a) satu judul satu eksemplar per anggota; (b) reservasi ditolak bagi anggota berdenda atau terlambat; (c) perpanjangan dihitung dari jatuh tempo lama; (d) masa berlaku token reset 1 jam; (e) admin tidak dapat mengubah dirinya dan admin terakhir dilindungi | PRD-004, 006, 008, 016, 017 |

### 6.2 ERD

| # | Perubahan |
|---|---|
| 1 | `User`: tambah `passwordChangedAt` |
| 2 | `VerificationToken`: `token` menjadi `tokenHash`; tambah `type` dan `usedAt` |
| 3 | `Book`: `price` wajib (bilangan bulat rupiah); `isbn` opsional; `deletedAt` untuk soft delete |
| 4 | `BookCopy`: tambah `qrPrintedAt` |
| 5 | `Loan`: tambah `returnedById`, `lostAt`, `lostById`; status `LOST`; tidak ada status terlambat |
| 6 | `Fine`: tambah `type` (`LATE`, `LOST`), `paidById`, `note`; `loanId` unik |
| 7 | `Reservation`: `copyId`, `readyAt`, `expiresAt`, `cancelledAt` |
| 8 | Tiga objek database tambahan di bagian 4 (dua indeks unik parsial dan satu sequence) |

### 6.3 UI Design

Daftar halaman terkini: `/login`, `/register`, `/verify`, `/forgot-password`, `/reset-password`, `/books`, `/books/[id]`, `/scan`, `/my-loans`, `/my-reservations`, `/admin/dashboard`, `/admin/books`, `/admin/books/[id]`, `/admin/qr-print`, `/admin/return`, `/admin/loans`, `/admin/fines`, `/admin/users`. Halaman `/my-card` (kartu anggota digital) sudah dihapus dari scope. Komponen yang dipakai bersama: pemindai QR (`/scan` dan `/admin/return`), dialog konfirmasi, lencana status, spanduk peringatan, tabel dengan filter dan paginasi.

### 6.4 Design System

Aturan visual dan komponen (token warna, tipografi, radius, komponen UI & domain, status, aksesibilitas, aturan cetak) ada di `../design-system/design-system.md`. UI Design/Figma menampilkan wireframe per halaman; Design System mengatur cara tampilan dibangun. Bila token atau komponen berubah di kode, perbarui dokumen tersebut.

## 7. Pertanyaan Terbuka Gabungan

| # | Pertanyaan | PRD |
|---|---|---|
| 1 | Apakah seluruh email mahasiswa berpola `NIM@students.universitasmulia.ac.id`, dan apakah SMTP luar dapat mengirim ke domain tersebut? | PRD-001 |
| 2 | Zona waktu kampus yang dipakai (nilai awal WITA) | PRD-004, 005, 009 |
| 3 | Perlukah denda keterlambatan dibatasi maksimum (usulan: tidak melebihi harga buku)? | PRD-005 |
| 4 | Jenis kertas stiker QR yang akan dipakai (ukuran kisi) | PRD-011 |
| 5 | Nama penanggung jawab untuk kolom informasi dokumen | semua PRD |
