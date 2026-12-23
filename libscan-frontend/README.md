# LibScan

Sistem peminjaman mandiri buku perpustakaan kampus dengan QR Code.

## Arsitektur

| Aplikasi | Port | Peran |
|---|---|---|
| `libscan-frontend` (Next.js) | 3000 | UI, halaman, server actions, **proxy tipis** ke API backend, cookie sesi httpOnly. Tidak memegang database. |
| `libscan-backend` (NestJS) | 4000 | **Satu-satunya** pemilik basis data (Prisma + PostgreSQL). Seluruh logika bisnis dan endpoint API. |

Alur: browser -> Next.js (cookie `libscan_session`) -> proxy `/api/proxy/[...path]` -> NestJS (`Authorization: Bearer`) -> PostgreSQL.

- Frontend tidak punya Prisma/DB lagi. Skema & migrasi hanya ada di `libscan-backend/prisma`.
- Dua `.env` (frontend dan backend) harus memakai **`JWT_SECRET` yang sama** agar cookie sesi bisa diteruskan sebagai Bearer.
- Endpoint API lengkap ada di backend, mengikuti `../documents/PRD/PRD-001..017`.

## Prasyarat

- Node.js 26+
- Docker Desktop
- Kedua aplikasi (`libscan-backend` dan `libscan-frontend`) — jalankan backend lebih dulu

## Database

LibScan memakai container PostgreSQL yang sudah ada di mesin ini:

| Container | Port | Database |
|---|---|---|
| `postgres` | 5432 | `libscan` (LibScan) dan `nestjs_db` (proyek lain, tidak diubah) |
| `pgadmin` | 5050 | antarmuka pgAdmin |

`nestjs_db` sengaja dibiarkan utuh. LibScan memakai database sendiri di instance
yang sama.

### Menyiapkan dari nol

Bila container `postgres` belum ada, buat sekali:

```bash
docker run -d --name postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=postgres \
  -p 5432:5432 \
  -v postgres_data:/var/lib/postgresql/data \
  --restart unless-stopped \
  postgres:16-alpine
```

Lalu buat role dan database LibScan:

```bash
docker exec postgres psql -U postgres -c "CREATE ROLE libscan WITH LOGIN PASSWORD 'libscan' CREATEDB;"
docker exec postgres psql -U postgres -c "CREATE DATABASE libscan OWNER libscan;"
```

`CREATEDB` diperlukan karena `prisma migrate dev` membuat shadow database.

### Menyiapkan backend (database dimiliki backend)

```bash
cd libscan-backend
npm install
cp .env.example .env          # isi DATABASE_URL + JWT_SECRET
npm run db:up                 # nyalakan container postgres + pgadmin
npm run db:migrate            # terapkan migrasi
npm run db:generate
npm run db:seed               # isi data contoh
npm run start:dev             # :4000
```

### Menyiapkan frontend

```bash
cd libscan-frontend
npm install
cp .env.example .env          # isi JWT_SECRET (sama dengan backend) + API_BASE_URL=http://localhost:4000
npm run dev                   # :3000
```

Buka [http://localhost:3000](http://localhost:3000).

### Perintah lain (database)

Perintah `db:*` ada di `libscan-backend` (pemilik database):

```bash
npm run db:studio   # Prisma Studio
npm run db:reset    # hapus lalu bangun ulang database + seed
npm run db:down     # hentikan container
```

### Membuka di pgAdmin

pgAdmin berjalan di dalam Docker, jadi host database **bukan** `localhost`.
Daftarkan server baru sekali di [http://localhost:5050](http://localhost:5050):

| Kolom | Nilai |
|---|---|
| Host | `host.docker.internal` |
| Port | `5432` |
| Maintenance database | `libscan` |
| Username | `libscan` |
| Password | `libscan` |

## Akun demo (hasil seed)

| Peran | Email | Password |
|---|---|---|
| Admin | admin@perpustakaan.example.ac.id | admin12345 |
| Petugas | budi@perpustakaan.example.ac.id | petugas12345 |
| Anggota | 2412005@students.universitasmulia.ac.id | mahasiswa12345 |

Anggota lain memakai NIM 2412001 sampai 2412004 dengan password yang sama.
Akun 2412006 sengaja berstatus `PENDING` untuk menguji alur verifikasi email.

## Fitur yang sudah jalan

**Publik**

- Landing page di `/` berisi masalah, cara kerja, dan aturan pinjam.
- Katalog `/books` dengan pencarian judul/penulis/ISBN, filter kategori, filter ketersediaan, urutan, dan paginasi.
- Detail buku `/books/[id]` dengan rincian eksemplar, jumlah antrean, dan tombol reservasi.

**Anggota**

- `/scan` memindai QR lewat kamera atau input kode manual, menampilkan pratinjau, lalu mencatat pinjaman setelah tombol Pinjam ditekan.
- `/my-loans` menampilkan ringkasan, tab Aktif/Riwayat/Denda, perpanjangan sekali, dan tombol "Tambahkan pengingat ke kalender" yang langsung membuka aplikasi kalender bawaan perangkat: Apple Calendar di iPhone/iPad dan Google Calendar di Android (tanpa mengunduh berkas).
- `/my-reservations` menampilkan posisi antrean, batas ambil, dan pembatalan reservasi.

**Petugas dan admin**

- `/admin/dashboard` berisi kartu ringkasan, daftar perlu perhatian, grafik tren, buku terpopuler, dan judul paling banyak diantre.
- `/admin/return` memproses pengembalian lewat scan, menghitung denda, dan meneruskan eksemplar ke antrean.
- `/admin/loans` memantau seluruh pinjaman, menandai buku hilang, dan menampilkan linimasa.
- `/admin/fines` mencatat pelunasan tunai per denda atau sekaligus per anggota.
- `/admin/books` dan detailnya mengelola judul, eksemplar, dan penyembunyian judul.
- `/admin/qr-print` mencetak stiker QR A4 dengan kisi 4x9.
- `/admin/users` mengelola akun, peran, dan status (khusus admin).

**Aturan yang diterapkan**

- Pinjam 7 hari, jatuh tempo 23.59.59 WITA.
- Maksimal 3 pinjaman aktif, perpanjangan 1 kali.
- Denda Rp1.000 per hari, denda buku hilang sebesar harga buku.
- Reservasi ditahan 2 hari, maksimal 2 reservasi aktif.
- Peminjaman diblokir bila ada denda belum lunas atau pinjaman terlambat.

## Catatan mode demo

- `DEMO_MODE=true` menampilkan tautan verifikasi dan reset password langsung di layar, karena SMTP belum dipasang.
- Halaman `/login` menyediakan tombol masuk cepat untuk tiga akun seed.
- Penghangusan reservasi yang lewat batas ambil berjalan sebagai cron 15 menit di backend.
- Kamera browser hanya aktif di HTTPS atau localhost. Input kode manual selalu tersedia.

## Alur demo 6 menit

1. Buka `/`, lalu Katalog. Coba cari "basis" dan filter "Hanya yang tersedia".
2. Masuk sebagai Anggota lewat tombol masuk cepat.
3. Buka Pindai, ketik kode eksemplar yang tersedia, tekan Pinjam, lihat bukti dan jatuh tempo.
4. Buka Pinjaman Saya, perpanjang sekali, lalu tekan "Tambahkan pengingat ke kalender".
5. Keluar, masuk sebagai Petugas, buka Pengembalian, proses kode yang barusan dipinjam.
6. Buka Pinjaman, tandai satu pinjaman hilang. Lalu buka Denda dan lunasi satu denda.
7. Masuk sebagai Admin, buka Dashboard, lalu Kelola Akun untuk menambah petugas.

## Struktur data

Skema dan migrasi dimiliki `libscan-backend` (`libscan-backend/prisma`). Skema mengikuti
`../documents/ERD.mmd`: `User`, `VerificationToken`, `Book`, `BookCopy`, `Loan`, `Fine`,
`Reservation`.

Objek database yang tidak bisa dideklarasikan di Prisma dibuat lewat migrasi SQL
(`prisma/migrations/20261214112500_partial_indexes_and_code_sequence`):

- `book_copy_code_seq` + `next_book_copy_code()` untuk kode `BK-000123`
- indeks unik parsial `loan_one_active_per_copy`
- indeks unik parsial `reservation_one_active_per_user_book`

Frontend tidak memakai Prisma sama sekali; data diambil lewat proxy ke API backend.
