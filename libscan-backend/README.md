# LibScan Backend

Backend NestJS untuk aplikasi perpustakaan LibScan (Sistem Peminjaman Buku Mandiri dengan QR Code).
**Pemilik satu-satunya basis data** (Prisma + PostgreSQL): skema, migrasi, dan seluruh logika bisnis ada di sini.

## Menjalankan

```bash
npm install
cp .env.example .env          # isi DATABASE_URL + JWT_SECRET
npm run db:up                 # nyalakan container postgres + pgadmin
npm run db:migrate
npm run db:generate
npm run db:seed
npm run start:dev
```

Port default: `4000` (ubah lewat `PORT` di `.env`). Semua endpoint berawalan `/api`.

## Env

Lihat `.env.example`. Yang wajib:

| Variabel | Keterangan |
|---|---|
| `DATABASE_URL` | Koneksi PostgreSQL |
| `JWT_SECRET` | Harus **sama** dengan `.env` frontend (minimal 32 karakter) |
| `JWT_EXPIRES_IN_HOURS` | Masa berlaku sesi, default 8 |

Aturan bisnis & mode demo: `LOAN_DAYS`, `MAX_ACTIVE_LOANS`, `MAX_RENEWALS`, `RENEW_DAYS`,
`FINE_PER_DAY`, `RESERVATION_HOLD_DAYS`, `MAX_ACTIVE_RESERVATIONS`, `APP_TIMEZONE`,
`ALLOWED_EMAIL_DOMAIN`, `DEMO_MODE`, `APP_URL`, `SMTP_HOST/PORT/USER/PASS/FROM`,
`SEED_ADMIN_*`.

## Endpoint

Mengikuti `../documents/PRD/PRD-001..017`. Ringkasnya:

- **auth** — register, verify-email, resend-verification, login, me, logout, forgot-password, validate-reset-token, reset-password, demo-login
- **books** — daftar/detail/kategori
- **copies** — pratinjau eksemplar per kode
- **loans** — borrow, return, renew, mark-lost, me, me/summary, summary, daftar, detail
- **fines** — me, daftar, summary, pay, pay-all
- **reservations** — buat, me, cancel
- **admin** — books/copies/users/dashboard
- **qr** — `GET /api/qr/:code` (publik, dipakai `<img src>` di halaman cetak stiker)

## Sesi

- Browser memegang cookie httpOnly `libscan_session` (diatur frontend).
- Frontend meneruskan cookie sebagai `Authorization: Bearer` lewat proxy.
- `JwtAuthGuard` memeriksa Bearer, memuat user, menolak bila status bukan `ACTIVE`, dan
  menolak token yang `iat`-nya lebih awal dari `User.passwordChangedAt`.
- `@Roles("STAFF","ADMIN")` + `RolesGuard` untuk endpoint petugas/admin.

## Email

`src/mailer.ts` memakai SMTP (`SMTP_*`) bila diisi dan `DEMO_MODE` bukan `true`.
Dalam mode demo, email ditulis ke `.mail-outbox.log` dan tautan verifikasi/reset
dikembalikan sebagai `demoLink`. Kegagalan kirim tidak menggagalkan respons (`emailSent: false`).

## Pengingat kalender (PRD-009)

Tidak ada endpoint kalender. Tombol pengingat disusun di sisi klien (frontend) dan
langsung membuka aplikasi kalender bawaan perangkat: Apple Calendar di iPhone/iPad,
Google Calendar di Android. Tidak ada `.ics` di backend.

## Menjalankan test

```bash
npm test
```
