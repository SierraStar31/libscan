# LibScan

Sistem peminjaman mandiri buku perpustakaan kampus dengan QR Code.
Next.js (UI) + Prisma ORM v7 + PostgreSQL (Docker).

## Prasyarat

- Node.js 26+
- Docker Desktop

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

### Menyiapkan proyek

Buat file `.env` di akar proyek berisi dua variabel wajib:

```
DATABASE_URL="postgresql://libscan:libscan@localhost:5432/libscan?schema=public"
JWT_SECRET="ganti-dengan-rahasia-panjang-minimal-32-karakter"
```

Sisanya opsional: aturan bisnis seperti `LOAN_DAYS`, `MAX_ACTIVE_LOANS`, `FINE_PER_DAY`, dan `APP_TIMEZONE` sudah punya nilai bawaan di `lib/constants.ts`. Tambahkan `DEMO_MODE=true` bila ingin tautan verifikasi tampil di layar, dan `SEED_ADMIN_*` bila ingin mengubah akun admin hasil seed.

```bash
npm install
npm run db:up             # nyalakan container postgres + pgadmin
npm run db:migrate        # terapkan migrasi
npm run db:seed           # isi data contoh
```

Perintah lain:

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

## Menjalankan aplikasi

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

## Fitur yang sudah jalan

**Publik**

- Landing page di `/` berisi masalah, cara kerja, dan aturan pinjam.
- Katalog `/books` dengan pencarian judul/penulis/ISBN, filter kategori, filter ketersediaan, urutan, dan paginasi.
- Detail buku `/books/[id]` dengan rincian eksemplar, jumlah antrean, dan tombol reservasi.

**Anggota**

- `/scan` memindai QR lewat kamera atau input kode manual, menampilkan pratinjau, lalu mencatat pinjaman setelah tombol Pinjam ditekan.
- `/my-loans` menampilkan ringkasan, tab Aktif/Riwayat/Denda, perpanjangan sekali, dan tombol "Tambahkan pengingat ke kalender" yang membuka Calendar di iPhone, membuka Google Kalender dengan acara terisi di Android, atau mengunduh berkas `.ics` di desktop.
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
- Penghangusan reservasi yang lewat batas ambil dijalankan sebagai sapuan saat halaman reservasi dibuka, bukan cron.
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

Skema mengikuti `../documents/ERD.mmd`: `User`, `VerificationToken`, `Book`, `BookCopy`,
`Loan`, `Fine`, `Reservation`.

Objek database yang tidak bisa dideklarasikan di Prisma dibuat lewat migrasi SQL
(`prisma/migrations/20261214112500_partial_indexes_and_code_sequence`):

- `book_copy_code_seq` + `next_book_copy_code()` untuk kode `BK-000123`
- indeks unik parsial `loan_one_active_per_copy`
- indeks unik parsial `reservation_one_active_per_user_book`

Client Prisma digenerate ke `lib/generated/prisma` (tidak di-commit) dan dipakai
lewat singleton `lib/db.ts`.
