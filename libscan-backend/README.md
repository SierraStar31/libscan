# LibScan Backend

Backend NestJS untuk aplikasi perpustakaan LibScan. Data layer memakai Prisma + PostgreSQL.

## Menjalankan

```bash
npm install
npm run db:up
npm run db:migrate
npm run db:generate
npm run start:dev
```

Port default: `4000` (ubah lewat `PORT` di `.env`).

## Endpoint yang sudah diport dari Next.js

- `GET /api/qr/:code` — QR SVG untuk kode eksemplar (`BK-000001`)
- `GET /api/loans/:id/calendar.ics` — unduhan kalender jatuh tempo (butuh cookie sesi `libscan_session`)

## Catatan

- Cookie sesi JWT (`libscan_session`) dibaca dari request yang sama seperti frontend.
- Logika lain (aksi server, query, services) masih ada di `libscan-frontend` dan belum diport seluruhnya.
