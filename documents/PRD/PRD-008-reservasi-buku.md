# PRD-008 — Reservasi Buku

## 1. Informasi Dokumen

| Item | Isi |
|---|---|
| ID | PRD-008 |
| Versi | 0.1 |
| Status | Draf, menunggu pemeriksaan |
| Tanggal | 2026-12-14 |
| Penanggung jawab | [isi nama penanggung jawab] |
| Fitur | F-08 Reservasi buku |
| Proses terkait | P-07 Reservasi dan P-10 Penghangusan Reservasi (BPMN P-07 dan P-10) |
| Modul | Reservasi (`reservations`) |
| Aplikasi | `perpustakaan-api`, `perpustakaan-web` |
| Fitur terkait | F-03 Katalog, F-04 Peminjaman, F-05 Pengembalian, F-06 Perpanjangan, F-10 Manajemen koleksi |

## 2. Ringkasan

Jika semua eksemplar sebuah judul sedang tidak tersedia, anggota dapat **mengantre** dengan mereservasi judul itu. Saat sebuah eksemplar dikembalikan, sistem menahannya untuk anggota pertama di antrean selama **2 hari**; hanya anggota itu yang boleh meminjamnya. Jika tidak diambil sampai batas waktu, reservasi hangus dan eksemplar diteruskan ke anggota berikutnya atau kembali tersedia. Anggota dapat melihat posisi antrean, sisa waktu ambil, dan membatalkan reservasinya.

## 3. Latar Belakang dan Masalah

- Buku populer sering habis dan anggota harus bolak-balik mengecek ketersediaan, tanpa kepastian kapan mendapat giliran.
- Tanpa penahanan, buku yang baru dikembalikan bisa diambil siapa saja yang kebetulan lewat sehingga antrean tidak adil.
- Buku yang ditahan tidak boleh menggantung selamanya bila anggota tidak datang.
- Antrean harus tetap konsisten ketika kejadian terjadi bersamaan: pengembalian, pembatalan, kedaluwarsa, atau penambahan eksemplar baru.

## 4. Tujuan

| ID | Tujuan | Ukuran berhasil |
|---|---|---|
| G-1 | Giliran jelas | Anggota melihat posisi antrean dan status reservasinya |
| G-2 | Antrean adil | 100% pemenuhan mengikuti urutan waktu reservasi (FIFO) |
| G-3 | Buku tahanan aman | 0 eksemplar `RESERVED` yang berhasil dipinjam oleh anggota selain pemiliknya |
| G-4 | Buku tidak tertahan lama | Eksemplar yang ditahan dan tidak diambil dilepas ≤ 15 menit setelah batas waktu |
| G-5 | Tidak ada antrean ganda atau macet | 0 anggota dengan lebih dari satu reservasi aktif per judul; 0 judul dengan antrean menunggu padahal ada eksemplar `AVAILABLE` |
| G-6 | Konsisten di bawah kejadian bersamaan | Kejadian paralel tidak menghasilkan dua anggota `READY` untuk satu eksemplar |

## 5. Scope

**Dikerjakan**
- Membuat, melihat, dan membatalkan reservasi oleh anggota.
- Halaman `/my-reservations` dengan posisi antrean dan sisa waktu ambil.
- Promosi antrean: layanan bersama `ReservationQueueService.promoteNext` yang dipicu pengembalian, pembatalan, kedaluwarsa, dan penambahan eksemplar baru.
- Penghangusan otomatis reservasi yang tidak diambil (cron job).
- Pemenuhan reservasi saat anggota meminjam eksemplar yang ditahan (di F-04).

**Ditunda**
- Notifikasi (email atau WhatsApp) saat reservasi menjadi `READY`; anggota melihatnya di aplikasi dan lewat spanduk.
- Reservasi oleh petugas atas nama anggota.
- Prioritas antrean khusus.

**Tidak dikerjakan**
- Reservasi eksemplar tertentu; reservasi selalu per judul.
- Perpanjangan batas ambil.

## 6. Pengguna dan Hak Akses

Pengguna: semua peran yang login atas reservasinya sendiri. Anggota hanya melihat dan membatalkan reservasi miliknya (orang lain dijawab 404). Cron job berjalan sebagai proses sistem.

## 7. User Story

- **US-1** Sebagai anggota, saya ingin mengantre untuk buku yang sedang habis, supaya mendapat giliran tanpa mengecek berulang.
- **US-2** Sebagai anggota, saya ingin tahu posisi antrean saya, supaya bisa memperkirakan kapan buku tersedia.
- **US-3** Sebagai anggota, saya ingin buku ditahan untuk saya saat tiba giliran, dengan batas waktu yang jelas, supaya tidak diambil orang lain.
- **US-4** Sebagai anggota, saya ingin membatalkan reservasi yang tidak lagi saya perlukan, supaya antrean tidak tertahan oleh saya.
- **US-5** Sebagai anggota yang menunggu, saya ingin reservasi orang yang tidak mengambil bukunya dihanguskan, supaya giliran saya tidak tertunda lama.
- **US-6** Sebagai petugas, saya ingin eksemplar yang ditahan tercatat jelas, supaya tidak dipinjamkan ke orang lain.
- **US-7** Sebagai pengelola, saya ingin antrean tetap benar ketika banyak kejadian bersamaan, supaya tidak ada pertengkaran soal giliran.

## 8. Kebutuhan Fungsional

| ID | Kebutuhan | Story |
|---|---|---|
| FR-1 | `POST /reservations` membuat reservasi `WAITING` untuk `bookId` bila semua syarat terpenuhi | US-1 |
| FR-2 | Syarat membuat reservasi: akun `ACTIVE`; judul ada dan tidak dihapus; tidak ada eksemplar `AVAILABLE` tetapi ada minimal satu eksemplar beredar (bukan `LOST`); belum punya reservasi aktif (`WAITING` atau `READY`) untuk judul ini; tidak sedang meminjam judul ini; jumlah reservasi aktif kurang dari batas; tidak punya denda belum lunas atau pinjaman terlambat | US-1 |
| FR-3 | `GET /reservations/me` mengembalikan reservasi milik pemanggil beserta status, posisi antrean (untuk `WAITING`), dan batas ambil (untuk `READY`) | US-2 |
| FR-4 | Posisi antrean = jumlah reservasi `WAITING` untuk judul yang sama dengan `createdAt` lebih awal atau sama (urut `id`) ditambah satu | US-2 |
| FR-5 | `DELETE /reservations/:id` membatalkan reservasi `WAITING` atau `READY` milik pemanggil; status menjadi `CANCELLED` | US-4 |
| FR-6 | Jika yang dibatalkan berstatus `READY`, eksemplar yang ditahan dilepas dengan memanggil `promoteNext`: diberikan ke reservasi `WAITING` tertua atau menjadi `AVAILABLE` | US-4, US-5 |
| FR-7 | `promoteNext(bookId, copyId)`: memilih reservasi `WAITING` tertua untuk judul itu dengan penguncian baris (`FOR UPDATE SKIP LOCKED`); jika ada, set reservasi `READY` dengan `copyId`, `readyAt`, `expiresAt` (sekarang + `RESERVATION_HOLD_DAYS` hari akhir hari) dan eksemplar `RESERVED`; jika tidak ada, eksemplar `AVAILABLE` | US-3 |
| FR-8 | `promoteNext` dipanggil pada empat kejadian: pengembalian (F-05), pembatalan reservasi `READY` (FR-6), penghangusan (FR-10), dan penambahan eksemplar baru pada judul yang punya antrean (F-10) | US-5 |
| FR-9 | Eksemplar `RESERVED` hanya dapat dipinjam oleh pemilik reservasi `READY` yang `expiresAt`-nya belum lewat (diterapkan di F-04); saat dipinjam, reservasi menjadi `FULFILLED` | US-3, US-6 |
| FR-10 | Cron job berjalan setiap 15 menit: untuk setiap reservasi `READY` yang `expiresAt`-nya sudah lewat, set `EXPIRED`, lepaskan eksemplar, lalu panggil `promoteNext` | US-5 |
| FR-11 | Tombol Reservasi di detail buku (F-03) memanggil `POST /reservations`; keberhasilan mengarahkan ke `/my-reservations` | US-1 |
| FR-12 | Halaman `/my-reservations` memiliki tab Aktif (`WAITING` dan `READY`) dan Riwayat (`FULFILLED`, `EXPIRED`, `CANCELLED`); untuk `READY` tampil kode eksemplar dan "Ambil sebelum <tanggal dan jam>" dengan petunjuk "Pindai QR eksemplar ini di tab Pindai"; untuk `WAITING` tampil "Antrean ke-N" | US-2, US-3 |
| FR-13 | Spanduk di `/books` dan `/my-loans` memberi tahu anggota bila ada reservasi `READY` dengan batas ambilnya | US-3 |
| FR-14 | Seluruh perubahan status reservasi dan eksemplar dalam satu kejadian dilakukan dalam satu transaksi | US-7 |
| FR-15 | Semua penolakan memakai kode galat dan pesan Indonesia (daftar di bagian 11) | US-1 |

## 9. Aturan Bisnis

| ID | Aturan |
|---|---|
| BR-1 | Reservasi per judul, bukan per eksemplar |
| BR-2 | Boleh mereservasi hanya bila tidak ada eksemplar `AVAILABLE` (BR-06 Business Process); eksemplar `LOST` tidak dihitung beredar |
| BR-3 | Antrean berjalan FIFO berdasarkan `createdAt`, lalu `id` |
| BR-4 | Maksimal reservasi aktif per anggota `MAX_ACTIVE_RESERVATIONS` (nilai awal 2); aktif = `WAITING` atau `READY` |
| BR-5 | Satu anggota hanya boleh memiliki satu reservasi aktif per judul, dijaga indeks unik parsial |
| BR-6 | Anggota tidak boleh mereservasi judul yang sedang ia pinjam |
| BR-7 | Anggota dengan denda belum lunas atau pinjaman terlambat tidak boleh membuat reservasi baru, agar buku tidak tertahan untuk orang yang tidak bisa meminjam (aturan tambahan) |
| BR-8 | Masa tahan: `RESERVATION_HOLD_DAYS` (nilai awal 2) hari, berakhir pukul 23.59.59 zona waktu kampus pada hari ke-2 |
| BR-9 | Setelah `expiresAt` lewat, anggota tidak lagi berhak atas eksemplar walaupun cron job belum memprosesnya |
| BR-10 | Status akhir: `FULFILLED`, `EXPIRED`, `CANCELLED` tidak dapat diubah lagi |
| BR-11 | Anggota yang reservasinya hangus boleh mereservasi judul itu lagi dan masuk ke akhir antrean |
| BR-12 | Jika anggota dengan reservasi `READY` kemudian tidak boleh meminjam (misalnya terkena denda), reservasinya tetap berjalan sampai habis waktu; ini risiko yang diterima |

**Status reservasi**

| Dari | Ke | Pemicu |
|---|---|---|
| (baru) | `WAITING` | Anggota membuat reservasi |
| `WAITING` | `READY` | `promoteNext` memilihnya |
| `WAITING` | `CANCELLED` | Anggota membatalkan |
| `READY` | `FULFILLED` | Anggota meminjam eksemplar yang ditahan |
| `READY` | `EXPIRED` | Batas ambil lewat (cron) |
| `READY` | `CANCELLED` | Anggota membatalkan |

**Contoh antrean** (judul dengan 2 eksemplar, keduanya dipinjam)

| Waktu | Kejadian | Hasil |
|---|---|---|
| Sen 09.00 | Dina reservasi | Dina `WAITING` (antrean ke-1) |
| Sen 10.00 | Eko reservasi | Eko `WAITING` (antrean ke-2) |
| Sel 08.00 | Eksemplar A dikembalikan | Dina `READY` sampai Kam 23.59; A `RESERVED` |
| Sel 09.00 | Eksemplar B dikembalikan | Eko `READY` sampai Kam 23.59; B `RESERVED` |
| Rab 15.00 | Dina meminjam A | Dina `FULFILLED`; A `BORROWED` |
| Jum 00.15 | Eko tidak datang | Eko `EXPIRED`; B `AVAILABLE` (tidak ada antrean) |

## 10. Alur

```mermaid
flowchart TD
  A["Anggota di detail buku, semua eksemplar tidak tersedia"] --> B["Tekan Reservasi"]
  B --> C["POST /reservations"]
  C --> D{"Syarat FR-2 terpenuhi?"}
  D -- tidak --> D1["Ditolak dengan alasan"]
  D -- ya --> E["Reservasi WAITING"]
  E --> F["Eksemplar dikembalikan atau dilepas"]
  F --> G["promoteNext: ambil WAITING tertua"]
  G --> H["Reservasi READY, eksemplar RESERVED, batas ambil 2 hari"]
  H --> I{"Anggota meminjam sebelum batas?"}
  I -- ya --> J["FULFILLED, eksemplar BORROWED"]
  I -- "dibatalkan" --> K["CANCELLED, eksemplar dilepas, promoteNext"]
  I -- "batas lewat (cron 15 menit)" --> L["EXPIRED, eksemplar dilepas, promoteNext"]
```

Proses lengkap per aktor ada di BPMN P-07 dan P-10.

**Titik pemanggilan `promoteNext`**

| Pemicu | Fitur |
|---|---|
| Buku dikembalikan | F-05 |
| Reservasi `READY` dibatalkan | F-08 |
| Reservasi `READY` hangus | F-08 (cron) |
| Eksemplar baru ditambahkan untuk judul yang punya antrean | F-10 |

## 11. Data dan API

```prisma
enum ReservationStatus { WAITING READY FULFILLED EXPIRED CANCELLED }

model Reservation {
  id          String            @id @default(uuid())
  userId      String
  bookId      String
  copyId      String?
  status      ReservationStatus @default(WAITING)
  createdAt   DateTime          @default(now())
  readyAt     DateTime?
  expiresAt   DateTime?
  cancelledAt DateTime?
  @@index([bookId, status, createdAt])
  @@index([userId, status])
  @@index([status, expiresAt])
}
```

Indeks unik parsial (migrasi SQL): `CREATE UNIQUE INDEX reservation_one_active_per_user_book ON "Reservation"("userId","bookId") WHERE status IN ('WAITING','READY');`

| Method | Path | Isi | Akses |
|---|---|---|---|
| POST | `/reservations` | Membuat reservasi | Semua peran login |
| GET | `/reservations/me` | Reservasi milik sendiri (`active` dan `history`) | Semua peran login |
| GET | `/reservations/me/ready` | Reservasi READY yang menunggu diambil | Semua peran login |
| GET | `/reservations/eligibility/:bookId` | Alasan boleh/tidak boleh mereservasi | Semua peran login |
| DELETE | `/reservations/:id` | Membatalkan reservasi | Semua peran login (milik sendiri) |

**`POST /reservations`** — permintaan `{ "bookId": "7a1f..." }`, respons `200`:
```json
{ "id": "r1...", "status": "WAITING", "createdAt": "2026-12-14T02:15:00.000Z" }
```
Galat: `400`, `409` dengan `code`: `COPY_AVAILABLE_NOW` (masih ada eksemplar tersedia), `NO_COPIES_IN_CIRCULATION`, `ALREADY_RESERVED`, `ALREADY_BORROWING_TITLE`, `RESERVATION_LIMIT_REACHED`, `HAS_UNPAID_FINE`, `HAS_OVERDUE_LOAN`, dan `403 ACCOUNT_NOT_ACTIVE`.

**`GET /reservations/me`** → `200` `{ "active": [...], "history": [...] }` (tanpa paginasi). Item:
```json
{ "id": "r1...", "status": "READY", "createdAt": "2026-12-14T02:15:00.000Z",
  "book": { "id": "7a1f...", "title": "Basis Data Lanjut", "author": "A. Pratama" },
  "copy": { "code": "BK-000123" }, "position": null,
  "readyAt": "2026-12-15T01:00:00.000Z", "expiresAt": "2026-12-17T15:59:59.000Z",
  "cancelledAt": null }
```
Untuk `WAITING`: `position` berisi angka, `copy` dan `expiresAt` `null`. `history` berisi status `FULFILLED`, `EXPIRED`, `CANCELLED`.

**`GET /reservations/me/ready`** → `200` satu reservasi `READY` teratas (`id`, `expiresAt`, `book.title`, `copy.code`) atau `null`.

**`GET /reservations/eligibility/:bookId`** → `200` `{ "canReserve": true, "reason": null }`. `reason` salah satu `ReservationBlockReason` (lihat galat di atas) bila `canReserve` false.

**`DELETE /reservations/:id`** → `200` `{ "status": "CANCELLED" }`. Galat: `409 NOT_CANCELLABLE` (tidak ditemukan atau status akhir).

**Cron:** `@Cron('0 */15 * * * *')` pada `ReservationExpiryService.expireStale()`.

**Konfigurasi:** `RESERVATION_HOLD_DAYS=2`, `MAX_ACTIVE_RESERVATIONS=2`, `APP_TIMEZONE=Asia/Makassar`.

## 12. Tampilan

**Detail buku (`/books/[id]`, bagian dari F-03):** tombol **Reservasi** dengan penjelasan "Semua eksemplar sedang dipinjam. Kamu akan mengantre"; setelah sukses menampilkan posisi.

**`/my-reservations`**
- Tab Aktif: kartu per reservasi.
  - `WAITING`: judul, "Antrean ke-2", tombol Batalkan.
  - `READY`: judul, kode eksemplar, "Ambil sebelum Kamis 17 Des, 23.59", petunjuk memindai QR, tombol Pindai dan Batalkan.
- Tab Riwayat: status akhir (Terpenuhi, Hangus, Dibatalkan) dan tanggalnya.
- Dialog konfirmasi untuk pembatalan; keadaan kosong "Belum ada reservasi"; keadaan memuat dan gagal.

**Spanduk** biru di `/books` dan `/my-loans` untuk reservasi `READY`: "Buku *Basis Data Lanjut* siap diambil sampai Kamis 23.59".

## 13. Kasus Tidak Normal

| Kasus | Perilaku |
|---|---|
| Masih ada eksemplar `AVAILABLE` | 409 `COPY_AVAILABLE_NOW`, saran "Buku tersedia, pindai QR di rak" |
| Judul tanpa eksemplar beredar | 409 `NO_COPIES_IN_CIRCULATION` |
| Sudah punya reservasi aktif untuk judul ini | 409 `ALREADY_RESERVED` |
| Sedang meminjam judul ini | 409 `ALREADY_BORROWING_TITLE` |
| Sudah 2 reservasi aktif | 409 `RESERVATION_LIMIT_REACHED` |
| Ada denda belum lunas atau pinjaman terlambat | 409 dengan kode masing-masing |
| Dua permintaan reservasi bersamaan dari anggota yang sama | Indeks unik parsial menolak yang kedua dengan 409 `ALREADY_RESERVED` |
| Eksemplar menjadi tersedia tepat saat reservasi dibuat | Pemeriksaan FR-2 dalam transaksi; bila sudah ada eksemplar `AVAILABLE`, ditolak `COPY_AVAILABLE_NOW` |
| Dua pengembalian bersamaan untuk dua eksemplar judul yang sama dengan satu antrean | `SKIP LOCKED` memastikan dua reservasi berbeda terpilih atau, bila hanya satu, eksemplar kedua menjadi `AVAILABLE`; tidak ada reservasi dipakai dua kali |
| Pembatalan bersamaan dengan promosi | Pembaruan bersyarat (`status = WAITING` atau `READY`); yang sudah `CANCELLED` dilewati |
| Anggota `READY` meminjam sesudah `expiresAt` tetapi sebelum cron | Ditolak oleh F-04 (BR-9) |
| Cron berhenti berjalan | Eksemplar tertahan lebih lama; BR-9 tetap mencegah penyalahgunaan; dipantau |
| Eksemplar baru ditambahkan saat antrean ada | `promoteNext` langsung menahannya untuk antrean pertama |
| Eksemplar yang ditahan ditandai hilang | Reservasi `READY` kembali ke `WAITING` posisi awalnya (`copyId` dikosongkan) dan antrean menunggu eksemplar lain; kasus ini dikelola F-14 |
| Judul dihapus saat ada antrean | Penghapusan ditolak selama ada reservasi aktif (F-10) |
| Akun anggota dinonaktifkan saat `READY` | Reservasi tetap sampai hangus; tidak bisa dipinjam karena akun nonaktif |
| Membatalkan reservasi orang lain | 404 |

## 14. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan | Target |
|---|---|---|---|
| NFR-1 | Performa | `POST /reservations` dan `DELETE /reservations/:id` | ≤ 500 ms p95 |
| NFR-2 | Performa | `GET /reservations/me` | ≤ 400 ms p95 |
| NFR-3 | Konkurensi | Promosi antrean paralel | Satu eksemplar paling banyak untuk satu reservasi; satu reservasi paling banyak satu eksemplar |
| NFR-4 | Integritas | Perubahan reservasi dan eksemplar | Satu transaksi per kejadian |
| NFR-5 | Ketepatan waktu | Pelepasan eksemplar hangus | ≤ 15 menit setelah `expiresAt` |
| NFR-6 | Keamanan | Reservasi hanya milik pemanggil; identitas dari token | 404 untuk milik orang lain |
| NFR-7 | Keandalan | Kegagalan satu reservasi di cron tidak menghentikan yang lain | Per item dibungkus transaksi sendiri dan galatnya dicatat |
| NFR-8 | Idempotensi | Cron boleh berjalan ulang atau dobel tanpa efek ganda | Pembaruan bersyarat `status = READY` |
| NFR-9 | Aksesibilitas | Status tidak hanya berupa warna; dapat dipakai di 360 px | Lolos pemeriksaan manual |

## 15. Keamanan dan Privasi

| Ancaman | Penanganan |
|---|---|
| Menimbun antrean dengan banyak reservasi | Batas 2 reservasi aktif, satu per judul (BR-4, BR-5) |
| Menahan buku tanpa niat mengambil | Batas ambil 2 hari dan penghangusan otomatis (BR-8, FR-10) |
| Mengambil buku yang ditahan orang lain | Pemeriksaan pemilik dan masa berlaku di F-04 (FR-9, BR-9) |
| Membatalkan reservasi orang lain | Filter pemilik dan 404 (NFR-6) |
| Mengetahui siapa yang mengantre | Katalog hanya menampilkan jumlah antrean; posisi hanya dilihat pemilik |

**Privasi:** reservasi menunjukkan buku yang diminati anggota; hanya terlihat oleh pemilik, petugas, dan admin. Nama anggota yang ditahan untuknya hanya muncul pada kartu hasil pengembalian petugas (F-05).

## 16. Pemantauan dan Logging

| Kejadian | Isi log |
|---|---|
| Reservasi dibuat atau dibatalkan | ID reservasi, ID anggota, ID judul |
| Promosi antrean | ID reservasi, ID eksemplar |
| Penghangusan oleh cron | Jumlah diproses, jumlah gagal, durasi |

Diperhatikan: cron terakhir berjalan (alarm bila lebih dari 1 jam), jumlah reservasi `READY` yang hangus (tanda anggota tidak sempat mengambil), dan judul dengan antrean terpanjang.

## 17. Strategi Pengujian dan Test Case

| Tingkat | Cakupan |
|---|---|
| Unit backend | `promoteNext`, perhitungan posisi dan `expiresAt`, semua syarat FR-2 |
| Integrasi API | Alur penuh: reservasi, pengembalian, promosi, peminjaman, hangus, batal |
| Konkurensi | Reservasi paralel, pengembalian paralel, pembatalan saat promosi |
| Cron | Dijalankan manual dengan waktu dimajukan |
| Manual | Spanduk, halaman Reservasi Saya, alur lengkap di HP |

| ID | Skenario | Hasil yang diharapkan | AC |
|---|---|---|---|
| TC-1 | Reservasi saat semua eksemplar dipinjam | 201 `WAITING`, posisi benar | AC-1 |
| TC-2 | Reservasi saat ada eksemplar `AVAILABLE` | 409 `COPY_AVAILABLE_NOW` | AC-1 |
| TC-3 | Reservasi judul tanpa eksemplar beredar | 409 `NO_COPIES_IN_CIRCULATION` | AC-1 |
| TC-4 | Reservasi kedua pada judul yang sama | 409 `ALREADY_RESERVED` | AC-2 |
| TC-5 | Reservasi judul yang sedang dipinjam sendiri | 409 `ALREADY_BORROWING_TITLE` | AC-2 |
| TC-6 | Reservasi ketiga (batas 2) | 409 `RESERVATION_LIMIT_REACHED` | AC-3 |
| TC-7 | Anggota dengan denda atau pinjaman terlambat | 409 dengan kode masing-masing | AC-4 |
| TC-8 | Dua permintaan reservasi paralel dari anggota yang sama | Satu akun reservasi saja | AC-5 |
| TC-9 | Tiga reservasi, lalu pengembalian | Hanya yang tertua `READY`; eksemplar `RESERVED`; `expiresAt` benar | AC-6, AC-7 |
| TC-10 | Pemilik reservasi meminjam eksemplar ditahan | `FULFILLED`; eksemplar `BORROWED` | AC-8 |
| TC-11 | Anggota lain memindai eksemplar yang ditahan | 409 | AC-9 |
| TC-12 | Batas ambil lewat lalu cron berjalan | `EXPIRED`; eksemplar diteruskan ke antrean berikutnya atau `AVAILABLE` | AC-10 |
| TC-13 | Pemilik meminjam setelah `expiresAt`, sebelum cron | Ditolak | AC-10 |
| TC-14 | Batalkan reservasi `WAITING` | `CANCELLED`; posisi lain naik | AC-11 |
| TC-15 | Batalkan reservasi `READY` | `CANCELLED`; eksemplar diteruskan atau `AVAILABLE` | AC-11 |
| TC-16 | Batalkan reservasi berstatus akhir | 409 | AC-12 |
| TC-17 | Batalkan reservasi milik orang lain | 404 | AC-13 |
| TC-18 | Tambah eksemplar baru pada judul dengan antrean | Eksemplar langsung ditahan untuk antrean pertama | AC-14 |
| TC-19 | Dua pengembalian paralel, dua reservasi menunggu | Dua reservasi berbeda `READY`, masing-masing satu eksemplar | AC-15 |
| TC-20 | Pembatalan bersamaan dengan pengembalian | Tidak ada galat; reservasi berikutnya terpilih | AC-15 |
| TC-21 | Jalankan cron dua kali berturut-turut | Hasil sama (idempoten) | AC-16 |
| TC-22 | Satu reservasi gagal diproses di cron (simulasi) | Yang lain tetap diproses | AC-16 |
| TC-23 | Tampilan `/my-reservations` untuk setiap status | Teks dan tombol sesuai | AC-17 |
| TC-24 | Spanduk saat ada `READY` | Tampil dengan batas ambil | AC-17 |
| TC-25 | Ukur waktu respons | Memenuhi NFR-1 dan NFR-2 | AC-18 |
| TC-26 | Jalankan contoh antrean di bagian 9 | Hasil persis sesuai tabel | AC-6, AC-10 |

## 18. Acceptance Criteria

| ID | Kriteria | Kebutuhan |
|---|---|---|
| AC-1 | Reservasi hanya diterima bila tidak ada eksemplar tersedia dan ada eksemplar beredar | FR-2, BR-2 |
| AC-2 | Satu reservasi aktif per judul per anggota; tidak bisa mereservasi judul yang sedang dipinjam | BR-5, BR-6 |
| AC-3 | Batas reservasi aktif ditegakkan | BR-4 |
| AC-4 | Anggota dengan denda atau pinjaman terlambat tidak dapat mereservasi | BR-7 |
| AC-5 | Permintaan paralel tidak menghasilkan reservasi ganda | BR-5, NFR-3 |
| AC-6 | Promosi antrean mengikuti urutan FIFO | FR-7, BR-3, G-2 |
| AC-7 | Reservasi `READY` memiliki `copyId` dan `expiresAt` yang benar | FR-7, BR-8 |
| AC-8 | Pemilik meminjam eksemplar tahanan dan reservasinya terpenuhi | FR-9 |
| AC-9 | Anggota lain tidak dapat meminjam eksemplar tahanan | FR-9, G-3 |
| AC-10 | Reservasi yang lewat batas hangus dan eksemplar dilepas tepat waktu | FR-10, BR-9, NFR-5, G-4 |
| AC-11 | Pembatalan melepas eksemplar tahanan dan menaikkan posisi lain | FR-5, FR-6 |
| AC-12 | Reservasi berstatus akhir tidak dapat dibatalkan | BR-10 |
| AC-13 | Anggota tidak dapat membatalkan atau melihat reservasi orang lain | NFR-6 |
| AC-14 | Penambahan eksemplar baru menggerakkan antrean | FR-8, G-5 |
| AC-15 | Kejadian bersamaan tidak membuat satu eksemplar dipakai dua reservasi | NFR-3, G-6 |
| AC-16 | Cron idempoten dan tahan kegagalan satu item | NFR-7, NFR-8 |
| AC-17 | Halaman dan spanduk menampilkan status, posisi, dan batas ambil | FR-12, FR-13, G-1 |
| AC-18 | Waktu respons memenuhi target | NFR-1, NFR-2 |

## 19. Definition of Done

- [ ] Semua FR dan NFR terpenuhi, semua AC lolos.
- [ ] Test unit, integrasi, konkurensi, dan cron lolos.
- [ ] Uji manual TC-1 sampai TC-26 dicatat hasilnya.
- [ ] Indeks unik parsial `reservation_one_active_per_user_book` ada di migrasi.
- [ ] `ReservationQueueService.promoteNext` dipakai oleh F-05 dan F-10.
- [ ] Cron terdaftar dan terpantau (waktu jalan terakhir tercatat).
- [ ] Endpoint terdokumentasi di Swagger.

## 20. Dependensi dan Asumsi

**Dependensi:** F-03 (tombol reservasi), F-04 (pinjam eksemplar tahanan, pemeriksaan BR-9), F-05 dan F-10 (memanggil `promoteNext`), F-14 (eksemplar yang ditahan lalu hilang), `@nestjs/schedule`.

**Asumsi**
- Anggota membuka aplikasi cukup sering untuk melihat status `READY` dalam 2 hari (tanpa notifikasi luar).
- Satu instans server menjalankan cron; bila ada lebih dari satu, pembaruan bersyarat tetap menjaga hasil.
- Zona waktu kampus WITA.

## 21. Risiko dan Rilis

| Risiko | Penanganan |
|---|---|
| Anggota tidak tahu reservasinya sudah `READY` | Spanduk di aplikasi; notifikasi luar ditunda |
| Eksemplar tertahan di rak karena anggota tidak datang | Hangus otomatis; batas 2 hari |
| Anggota `READY` tidak boleh meminjam (kena denda) | Diterima sebagai risiko (BR-12) |
| Cron tidak berjalan | Pemeriksaan BR-9 pada peminjaman; pemantauan waktu jalan terakhir |
| Logika antrean salah saat paralel | Penguncian `SKIP LOCKED`, pembaruan bersyarat, dan uji konkurensi |

**Rilis:** satu tahap setelah F-04, F-05, F-10 siap.

## 22. Keputusan dan Pertanyaan Terbuka

| ID | Soal | Keputusan |
|---|---|---|
| K-1 | Frekuensi penghangusan | Setiap 15 menit (menyempurnakan "harian" pada Business Process P-10) |
| K-2 | Pembuat reservasi yang kena denda atau terlambat | Ditolak (BR-7, aturan tambahan) |
| K-3 | Notifikasi saat `READY` | Hanya di aplikasi; email dan WhatsApp ditunda |
| K-4 | Pemilihan reservasi | FIFO dengan `SKIP LOCKED` |
| K-5 | Reservasi per judul atau eksemplar | Per judul |
| K-6 | Hasil bila eksemplar tahanan hilang | Reservasi kembali `WAITING` |

Tidak ada pertanyaan terbuka.