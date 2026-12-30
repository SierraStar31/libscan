# PRD-004 — Peminjaman Mandiri

## 1. Informasi Dokumen

| Item | Isi |
|---|---|
| ID | PRD-004 |
| Versi | 0.1 |
| Status | Draf, menunggu pemeriksaan |
| Tanggal | 2026-12-14 |
| Penanggung jawab | [isi nama penanggung jawab] |
| Fitur | F-04 Peminjaman mandiri |
| Proses terkait | P-04 Peminjaman Mandiri (BPMN P-04) |
| Modul | Sirkulasi (`loans`) |
| Aplikasi | `perpustakaan-api`, `perpustakaan-web` |
| Fitur terkait | F-03 Katalog, F-05 Pengembalian, F-06 Perpanjangan, F-08 Reservasi, F-11 QR eksemplar, F-13 Kelola denda |

## 2. Ringkasan

Anggota meminjam buku sendiri tanpa antre di meja petugas: ambil buku dari rak, buka halaman **Pindai**, arahkan kamera HP ke QR di buku, lihat ringkasan buku, lalu tekan **Pinjam**. Server memeriksa syarat peminjaman, mencatat pinjaman dengan jatuh tempo 7 hari, dan mengubah status eksemplar. Seluruh pencatatan berjalan dalam satu transaksi database agar dua orang tidak bisa meminjam eksemplar yang sama dan agar batas jumlah pinjaman tidak bisa dilewati.

## 3. Latar Belakang dan Masalah

- Peminjaman manual membuat antrean di meja petugas dan menyita waktu petugas.
- Pencatatan tanggal kembali yang ditulis tangan rawan salah.
- Jika pemindaian langsung meminjam tanpa konfirmasi, anggota bisa tidak sengaja meminjam buku yang salah.
- Dua anggota yang memindai eksemplar yang sama hampir bersamaan, atau satu anggota yang memindai beberapa buku cepat-cepatan, bisa melewati pemeriksaan jika tidak dijaga di tingkat database.
- Buku yang ditahan untuk anggota yang mereservasi tidak boleh diambil orang lain.

## 4. Tujuan

| ID | Tujuan | Ukuran berhasil |
|---|---|---|
| G-1 | Peminjaman tanpa petugas | Anggota menyelesaikan peminjaman dari pemindaian sampai bukti dalam ≤ 30 detik |
| G-2 | Tidak ada pinjaman ganda | 0 eksemplar dengan lebih dari satu pinjaman `ACTIVE`, bahkan pada pemindaian bersamaan |
| G-3 | Aturan selalu ditegakkan | 100% pinjaman yang tersimpan memenuhi seluruh syarat BR-5 pada saat dibuat |
| G-4 | Batas pinjaman tidak bisa dilewati | Anggota tidak pernah memiliki lebih dari 3 pinjaman `ACTIVE`, bahkan dengan permintaan bersamaan |
| G-5 | Penolakan jelas | Setiap penolakan menyebut alasan dan langkah berikutnya |
| G-6 | Buku reservasi aman | Eksemplar yang ditahan hanya bisa dipinjam oleh pemilik reservasinya |

## 5. Scope

**Dikerjakan**
- Halaman Pindai dengan pemindai QR di browser dan input kode manual sebagai cadangan.
- Pratinjau eksemplar (`GET /copies/:code`) sebelum meminjam.
- Pencatatan pinjaman (`POST /loans/borrow`) dengan semua pemeriksaan syarat dan transaksi.
- Bukti peminjaman dengan jatuh tempo.
- Pemenuhan reservasi saat pemilik reservasi meminjam eksemplar yang ditahan.

**Ditunda**
- Peminjaman beberapa buku sekaligus dalam satu pemindaian beruntun (anggota memindai satu per satu).
- Struk atau bukti yang dapat diunduh.

**Tidak dikerjakan**
- Verifikasi bahwa anggota benar-benar memegang buku (batasan QR statis, dicatat di Business Process).
- Pembayaran atau penanganan denda (F-13).
- Peminjaman oleh petugas atas nama anggota.

## 6. Pengguna dan Hak Akses

Pengguna: anggota (`MEMBER`). Petugas dan admin boleh meminjam untuk diri sendiri seperti anggota. Semua endpoint memerlukan login dan akun `ACTIVE`. Tidak ada permission baru.

## 7. User Story

- **US-1** Sebagai anggota, saya ingin memindai QR di buku dan meminjamnya dari HP, supaya tidak antre di meja petugas.
- **US-2** Sebagai anggota, saya ingin melihat info buku dan menekan konfirmasi sebelum pinjaman dicatat, supaya tidak meminjam buku yang salah.
- **US-3** Sebagai anggota, saya ingin langsung tahu tanggal jatuh tempo setelah meminjam, supaya tahu kapan harus mengembalikan.
- **US-4** Sebagai anggota, saya ingin diberi tahu alasan yang jelas jika peminjaman ditolak, supaya tahu apa yang harus dilakukan.
- **US-5** Sebagai anggota yang kameranya bermasalah, saya ingin bisa mengetik kode buku, supaya tetap bisa meminjam.
- **US-6** Sebagai anggota yang mereservasi buku, saya ingin hanya saya yang bisa meminjam buku yang ditahan, supaya giliran saya terjamin.
- **US-7** Sebagai petugas, saya ingin sistem mencegah peminjaman ganda dan peminjaman melebihi batas, supaya data sirkulasi selalu benar.

## 8. Kebutuhan Fungsional

| ID | Kebutuhan | Story |
|---|---|---|
| FR-1 | Halaman `/scan` meminta izin kamera lalu menampilkan pemindai QR. Setelah QR terbaca, pemindaian berhenti dan halaman memanggil `GET /copies/:code` | US-1 |
| FR-2 | Kode yang dibaca harus berbentuk `BK-` diikuti 6 angka; bentuk lain ditolak di browser dengan pesan "QR ini bukan kode buku perpustakaan" tanpa memanggil server | US-4 |
| FR-3 | Pratinjau menampilkan judul, penulis, kode eksemplar, dan status. Jika boleh dipinjam, tombol **Pinjam** aktif; jika tidak, tombol dinonaktifkan disertai alasan | US-2, US-4 |
| FR-4 | Tombol **Pinjam** memanggil `POST /loans/borrow` dengan kode eksemplar; tombol tidak aktif selama permintaan berjalan | US-1 |
| FR-5 | Server memeriksa syarat meminjam (BR-5) di dalam transaksi dan mengunci baris anggota agar pemeriksaan jumlah pinjaman tidak bisa dilompati permintaan bersamaan | US-7 |
| FR-6 | Perubahan status eksemplar dilakukan dengan pembaruan bersyarat: hanya berhasil jika eksemplar masih `AVAILABLE` (atau `RESERVED` untuk pemilik reservasi yang masih berlaku) | US-7 |
| FR-7 | Pinjaman yang dibuat berstatus `ACTIVE`, `borrowedAt` waktu sekarang, `dueDate` akhir hari ke-7 pada zona waktu kampus (BR-2), `renewCount` 0 | US-3 |
| FR-8 | Jika eksemplar berasal dari reservasi `READY` milik anggota, reservasi menjadi `FULFILLED` dalam transaksi yang sama | US-6 |
| FR-9 | Respons sukses berisi data pinjaman: judul, kode eksemplar, tanggal pinjam, jatuh tempo, dan sisa kuota; halaman menampilkan kartu bukti dengan tautan "Tambah ke kalender" dan "Lihat pinjaman saya" | US-3 |
| FR-10 | Setiap penolakan memakai kode galat dan pesan khusus (daftar di bagian 11) dengan saran tindakan (misalnya "Bayar denda ke petugas" atau "Reservasi buku ini") | US-4 |
| FR-11 | Input manual: kolom kode di bawah pemindai dengan tombol Cek; hasilnya memakai alur yang sama dengan hasil pemindaian | US-5 |
| FR-12 | Jika izin kamera ditolak atau kamera tidak ada, halaman menampilkan penjelasan cara memberi izin dan tetap menyediakan input manual | US-5 |
| FR-13 | Jika eksemplar yang dipindai sedang dipinjam oleh anggota yang sama, pesannya "Buku ini sedang kamu pinjam" (bukan pesan tidak tersedia umum) | US-4 |
| FR-14 | Setelah selesai, tombol "Pindai buku lain" mengembalikan pemindai ke keadaan siap | US-1 |

## 9. Aturan Bisnis

| ID | Aturan |
|---|---|
| BR-1 | Lama peminjaman 7 hari, dari konfigurasi `LOAN_DAYS` |
| BR-2 | Jatuh tempo = pukul 23.59.59 pada hari ke-7 setelah hari peminjaman, pada zona waktu kampus (`APP_TIMEZONE`, nilai awal `Asia/Makassar`/WITA, perlu dikonfirmasi). Disimpan dalam UTC |
| BR-3 | Batas pinjaman aktif per anggota 3 buku, dari konfigurasi `MAX_ACTIVE_LOANS` |
| BR-4 | Pinjaman aktif = status `ACTIVE`. Pinjaman terlambat adalah pinjaman `ACTIVE` dengan `dueDate` sebelum sekarang |
| BR-5 | Syarat meminjam, semuanya harus terpenuhi: (a) akun `ACTIVE`; (b) eksemplar `AVAILABLE`, atau `RESERVED` untuk anggota pemilik reservasi `READY` yang belum lewat `expiresAt`; (c) tidak ada denda belum lunas; (d) tidak ada pinjaman terlambat; (e) jumlah pinjaman `ACTIVE` kurang dari batas; (f) tidak sedang meminjam eksemplar lain dari judul yang sama |
| BR-6 | Eksemplar `LOST` tidak bisa dipinjam |
| BR-7 | Satu eksemplar hanya boleh punya satu pinjaman `ACTIVE`, dijaga indeks unik parsial di database |
| BR-8 | Urutan penolakan bila lebih dari satu syarat gagal: akun tidak aktif, eksemplar tidak tersedia, denda, pinjaman terlambat, batas pinjaman, judul sama |
| BR-9 | Isi QR hanya kode eksemplar; tidak ada data lain |
| BR-10 | Pemindaian saja tidak mencatat apa pun; pinjaman baru tercatat setelah anggota menekan **Pinjam** |

Aturan (f) pada BR-5 adalah aturan tambahan yang belum ada di dokumen Business Process dan perlu ditambahkan saat dokumen itu direvisi.

## 10. Alur

```mermaid
flowchart TD
  A["Anggota membuka /scan"] --> B["Pindai QR atau ketik kode"]
  B --> C{"Format kode benar?"}
  C -- tidak --> C1["Pesan: bukan kode buku"]
  C -- ya --> D["GET /copies/:code, tampilkan pratinjau"]
  D --> E{"Eksemplar ada?"}
  E -- tidak --> E1["Buku tidak ditemukan"]
  E -- ya --> F["Anggota menekan Pinjam"]
  F --> G["POST /loans/borrow"]
  G --> H{"Semua syarat BR-5 terpenuhi?"}
  H -- tidak --> H1["Ditolak dengan alasan dan saran"]
  H -- ya --> I["Transaksi: ubah status eksemplar, buat pinjaman, penuhi reservasi bila ada"]
  I --> J{"Pembaruan bersyarat berhasil?"}
  J -- tidak --> J1["409 eksemplar sudah tidak tersedia"]
  J -- ya --> K["Tampilkan bukti dan jatuh tempo"]
```

**Langkah transaksi di server** (urutan penting)

1. Cari eksemplar berdasarkan kode; jika tidak ada, 404 `COPY_NOT_FOUND`.
2. Mulai transaksi. Kunci baris anggota (`SELECT ... FOR UPDATE`) agar permintaan bersamaan oleh anggota yang sama berjalan bergantian.
3. Periksa (a), (c), (d), (e), (f) dari BR-5 di dalam transaksi.
4. Ubah status eksemplar dengan pembaruan bersyarat (`updateMany` dengan `status = AVAILABLE`, atau `RESERVED` bila pemilik reservasi). Jika jumlah baris yang berubah 0, batalkan dengan 409.
5. Buat pinjaman. Jika benturan indeks unik pinjaman aktif terjadi, batalkan dengan 409.
6. Jika dari reservasi, ubah reservasi `READY` menjadi `FULFILLED` dengan pembaruan bersyarat.
7. Selesaikan transaksi. Tidak ada pemanggilan layanan luar di dalam transaksi.

**Contoh jatuh tempo** (zona waktu kampus)

| Waktu pinjam | Jatuh tempo |
|---|---|
| Senin 14 Des, 09.15 | Senin 21 Des, 23.59.59 |
| Kamis 17 Des, 23.50 | Kamis 24 Des, 23.59.59 |

## 11. Data dan API

Tabel: `Loan`, `BookCopy`, `Reservation`, `User`.

```prisma
enum LoanStatus { ACTIVE RETURNED LOST }
enum BookStatus { AVAILABLE BORROWED RESERVED LOST }

model BookCopy {
  id         String     @id @default(uuid())
  code       String     @unique            // BK-000123
  status     BookStatus @default(AVAILABLE)
  bookId     String
  qrPrintedAt DateTime?
  createdAt  DateTime   @default(now())
  book       Book       @relation(fields: [bookId], references: [id])
  loans      Loan[]
  @@index([bookId, status])
}

model Loan {
  id           String     @id @default(uuid())
  userId       String
  copyId       String
  borrowedAt   DateTime   @default(now())
  dueDate      DateTime
  returnedAt   DateTime?
  returnedById String?
  lostAt       DateTime?
  lostById     String?
  renewCount   Int        @default(0)
  status       LoanStatus @default(ACTIVE)
  @@index([userId, status])
  @@index([copyId, status])
  @@index([dueDate])
}
```

Indeks unik parsial dibuat lewat migrasi SQL (Prisma belum mendukungnya secara langsung):
`CREATE UNIQUE INDEX loan_one_active_per_copy ON "Loan"("copyId") WHERE status = 'ACTIVE';`

| Method | Path | Isi | Akses |
|---|---|---|---|
| GET | `/copies/:code` | Pratinjau eksemplar dan apakah bisa dipinjam oleh pemanggil | Semua peran login |
| POST | `/loans/borrow` | Mencatat peminjaman | Semua peran login |

**`GET /copies/:code`** → `200`
```json
{
  "found": true,
  "copy": {
    "id": "c1a2...", "code": "BK-000123", "status": "AVAILABLE",
    "title": "Basis Data Lanjut", "author": "A. Pratama", "bookId": "7a1f..."
  },
  "canBorrow": true,
  "blockedReason": null,
  "quota": { "active": 1, "max": 3 },
  "fromReservation": false
}
```
`fromReservation` bernilai `true` bila eksemplar ini ditahan (`RESERVED`) untuk reservasi milik pemanggil sendiri; halaman `/scan` memakainya untuk menampilkan "Pinjam dari reservasi".
`blockedReason` (bila `canBorrow` false): `COPY_NOT_AVAILABLE`, `COPY_RESERVED_FOR_OTHER`, `COPY_LOST`, `HAS_UNPAID_FINE`, `HAS_OVERDUE_LOAN`, `LOAN_LIMIT_REACHED`, `ALREADY_BORROWING_TITLE`, `BORROWED_BY_YOU`, `ACCOUNT_NOT_ACTIVE`. Pratinjau hanya memberi petunjuk; pemeriksaan resmi tetap pada `POST /loans/borrow`. Galat: `404 COPY_NOT_FOUND`.

**`POST /loans/borrow`**

Permintaan: `{ "code": "BK-000123" }`

Respons `200`:
```json
{
  "loan": {
    "id": "c9d0...", "title": "Basis Data Lanjut", "code": "BK-000123",
    "borrowedAt": "2026-12-14T02:15:00.000Z",
    "dueDate": "2026-12-21T15:59:59.000Z"
  },
  "quota": { "active": 2, "max": 3 }
}
```
Galat: `400 VALIDATION_FAILED`, `404 COPY_NOT_FOUND`, `409` dengan salah satu `code` di atas (selain `COPY_NOT_FOUND`), `403 ACCOUNT_NOT_ACTIVE`.

**Konfigurasi:** `LOAN_DAYS=7`, `MAX_ACTIVE_LOANS=3`, `APP_TIMEZONE=Asia/Makassar`.

## 12. Tampilan

**`/scan`**
- Area kamera dengan bingkai bidik, teks petunjuk "Arahkan kamera ke QR di sampul atau punggung buku".
- Di bawahnya: kolom "Atau ketik kode buku" dan tombol Cek.
- Setelah QR terbaca: kartu pratinjau (judul, penulis, kode, status) dan tombol **Pinjam**. Jika tidak boleh, tombol nonaktif dan teks alasan dengan saran (tombol "Reservasi buku ini" bila alasannya `COPY_NOT_AVAILABLE`, tautan ke Pinjaman Saya bila `BORROWED_BY_YOU`).
- Sisa kuota ditampilkan ("Kamu meminjam 1 dari 3 buku").
- Kartu bukti setelah sukses: judul, tanggal pinjam, **jatuh tempo** (ditebalkan), tombol Tambah ke Kalender, Lihat Pinjaman Saya, dan Pindai buku lain.
- Keadaan: meminta izin kamera, kamera aktif, kamera ditolak (penjelasan dan input manual), halaman bukan HTTPS (pesan "Buka lewat HTTPS" dan input manual), memproses, sukses, gagal.

Halaman dioptimalkan untuk HP (layar 360 px ke atas, tombol minimal 44 px).

## 13. Kasus Tidak Normal

| Kasus | Perilaku |
|---|---|
| QR bukan kode buku (URL, teks acak) | Ditolak di browser tanpa memanggil server |
| Kode tidak ada di database | 404 `COPY_NOT_FOUND` |
| Eksemplar sedang `BORROWED` | 409 `COPY_NOT_AVAILABLE`, tawaran reservasi |
| Eksemplar sedang dipinjam oleh anggota yang sama | 409 `BORROWED_BY_YOU` |
| Eksemplar `RESERVED` untuk anggota lain | 409 `COPY_RESERVED_FOR_OTHER` |
| Eksemplar `RESERVED` untuk anggota ini tetapi reservasi sudah lewat `expiresAt` | 409 `COPY_NOT_AVAILABLE`; menunggu proses hangus (F-08) |
| Eksemplar `LOST` | 409 `COPY_LOST` |
| Ada denda belum lunas | 409 `HAS_UNPAID_FINE`, saran bayar ke petugas |
| Ada pinjaman terlambat | 409 `HAS_OVERDUE_LOAN`, saran kembalikan buku dan lunasi denda |
| Sudah 3 pinjaman aktif | 409 `LOAN_LIMIT_REACHED` |
| Sudah meminjam judul yang sama | 409 `ALREADY_BORROWING_TITLE` |
| Akun `INACTIVE` atau `PENDING` | 403 `ACCOUNT_NOT_ACTIVE` (juga tertangkap oleh guard login) |
| Dua anggota menekan Pinjam bersamaan pada eksemplar sama | Satu 200; yang lain 409 `COPY_NOT_AVAILABLE` |
| Satu anggota meminjam tiga eksemplar berbeda bersamaan saat sudah punya 2 pinjaman | Satu berhasil; sisanya 409 `LOAN_LIMIT_REACHED` |
| Klik ganda pada tombol Pinjam | Permintaan kedua 409 (`BORROWED_BY_YOU`); hanya satu pinjaman tercatat |
| Judul buku sudah dihapus (soft delete) tetapi eksemplar masih di rak | Tetap bisa dipinjam bila tersedia; penghapusan judul hanya boleh saat tidak ada eksemplar beredar (F-10) |
| Koneksi putus setelah menekan Pinjam | Halaman menampilkan "Status tidak pasti" dan mengarahkan ke Pinjaman Saya untuk memeriksa; tidak mengirim ulang otomatis |
| Kamera tidak ada atau izin ditolak | Penjelasan dan input manual |
| Halaman dibuka lewat HTTP biasa | Kamera tidak aktif; pesan "Buka lewat HTTPS" dan input manual |

## 14. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan | Target |
|---|---|---|---|
| NFR-1 | Performa | `GET /copies/:code` | ≤ 300 ms p95 |
| NFR-2 | Performa | `POST /loans/borrow` | ≤ 800 ms p95 |
| NFR-3 | Performa | QR terbaca setelah diarahkan ke kamera | ≤ 3 detik pada cahaya biasa |
| NFR-4 | Konkurensi | Pemindaian bersamaan atas eksemplar yang sama, dan peminjaman bersamaan oleh anggota yang sama | Tepat satu pinjaman sah per eksemplar; batas 3 tidak terlampaui; tanpa deadlock |
| NFR-5 | Integritas | Pinjaman, perubahan status eksemplar, dan pemenuhan reservasi | Satu transaksi: semua tersimpan atau tidak sama sekali |
| NFR-6 | Keamanan | Endpoint wajib login dan akun `ACTIVE` | Tanpa itu 401 atau 403 |
| NFR-7 | Keandalan | Kegagalan jaringan tidak menyebabkan pinjaman ganda | Tidak ada pengiriman ulang otomatis |
| NFR-8 | Aksesibilitas dan responsif | Halaman Pindai dipakai di HP, tombol cukup besar, alternatif non-kamera tersedia | Lolos pemeriksaan manual |
| NFR-9 | Penguncian | Transaksi singkat, urutan kunci tetap (anggota lalu eksemplar), tanpa pemanggilan luar | 0 deadlock pada uji bersamaan |
| NFR-10 | Pembatasan | 30 permintaan peminjaman per menit per akun | Kelebihan 429 |

## 15. Keamanan dan Privasi

| Ancaman | Penanganan |
|---|---|
| Meminjam atas nama orang lain | Identitas peminjam selalu diambil dari token, bukan dari isi permintaan |
| Melewati batas pinjaman dengan permintaan paralel | Kunci baris anggota dan pemeriksaan dalam transaksi (FR-5) |
| Mengambil buku yang ditahan orang lain | Pemeriksaan pemilik reservasi dan batas waktu pada pembaruan bersyarat (BR-5, FR-6) |
| Memalsukan QR untuk meminjam kode sembarang | Kode hanya berguna jika ada di database dan memenuhi syarat; tidak membuka data pribadi |
| Menebak kode berurutan untuk memetakan koleksi | Pratinjau hanya menampilkan judul dan penulis yang sudah publik di katalog |
| Pinjam dari rumah dengan foto QR | Batasan yang diketahui (QR statis); dicatat sebagai keterbatasan, mitigasi pemeriksaan di pintu keluar |

**Privasi:** data yang dicatat: siapa meminjam eksemplar apa dan kapan. Hanya dapat dilihat oleh anggota yang bersangkutan, petugas, dan admin.

## 16. Pemantauan dan Logging

| Kejadian | Isi log |
|---|---|
| Pinjaman dibuat | ID pinjaman, ID anggota, ID eksemplar |
| Pinjaman ditolak | ID anggota, kode alasan |
| Benturan konkurensi (409 karena pembaruan bersyarat) | ID eksemplar |

Diperhatikan: banyaknya penolakan per alasan (menunjukkan aturan mana yang paling sering menghalangi), waktu respons `POST /loans/borrow`, dan jumlah benturan konkurensi. Tidak ada alert baru.

## 17. Strategi Pengujian dan Test Case

| Tingkat | Cakupan |
|---|---|
| Unit backend | Perhitungan jatuh tempo (zona waktu, pergantian hari), tiap syarat BR-5, urutan penolakan |
| Integrasi API | Semua jalur sukses dan penolakan; pemenuhan reservasi; benturan indeks unik |
| Konkurensi | Dua anggota satu eksemplar; satu anggota tiga eksemplar sekaligus saat kuota hampir penuh; klik ganda |
| Unit frontend | Validasi format kode, keadaan kamera, kartu pratinjau dan bukti |
| Manual | Uji di HP asli (iPhone dan Android) lewat HTTPS, termasuk izin kamera ditolak |

| ID | Skenario | Hasil yang diharapkan | AC |
|---|---|---|---|
| TC-1 | Pindai eksemplar `AVAILABLE`, tekan Pinjam | 200; pinjaman `ACTIVE`; eksemplar `BORROWED`; jatuh tempo benar | AC-1, AC-2 |
| TC-2 | Pinjam pukul 23.50 | Jatuh tempo 7 hari kemudian 23.59.59 zona kampus | AC-2 |
| TC-3 | Pindai tanpa menekan Pinjam | Tidak ada pinjaman tercatat | AC-3 |
| TC-4 | Pindai QR berisi URL biasa | Ditolak di browser | AC-4 |
| TC-5 | Kode tidak ada | 404 `COPY_NOT_FOUND` | AC-5 |
| TC-6 | Eksemplar `BORROWED` oleh anggota lain | 409 `COPY_NOT_AVAILABLE` dan tawaran reservasi | AC-6 |
| TC-7 | Eksemplar yang sedang dipinjam sendiri | 409 `BORROWED_BY_YOU` | AC-6 |
| TC-8 | Anggota dengan denda belum lunas | 409 `HAS_UNPAID_FINE` | AC-7 |
| TC-9 | Anggota dengan pinjaman terlambat | 409 `HAS_OVERDUE_LOAN` | AC-8 |
| TC-10 | Anggota dengan 3 pinjaman aktif | 409 `LOAN_LIMIT_REACHED` | AC-9 |
| TC-11 | Pinjam eksemplar kedua dari judul yang sama | 409 `ALREADY_BORROWING_TITLE` | AC-10 |
| TC-12 | Eksemplar `RESERVED` untuk anggota lain | 409 `COPY_RESERVED_FOR_OTHER` | AC-11 |
| TC-13 | Pemilik reservasi `READY` meminjam | 200; reservasi `FULFILLED` | AC-12 |
| TC-14 | Pemilik reservasi meminjam setelah `expiresAt` | 409 | AC-12 |
| TC-15 | Eksemplar `LOST` | 409 `COPY_LOST` | AC-13 |
| TC-16 | Dua anggota menekan Pinjam bersamaan pada eksemplar sama | Satu 200, satu 409; satu pinjaman `ACTIVE` | AC-14 |
| TC-17 | Anggota dengan 2 pinjaman meminjam 3 eksemplar berbeda bersamaan | Tepat satu berhasil; total 3 | AC-15 |
| TC-18 | Klik ganda tombol Pinjam | Satu pinjaman | AC-16 |
| TC-19 | Panggil endpoint tanpa login, dan dengan akun nonaktif | 401, lalu 401/403 | AC-17 |
| TC-20 | Kirim `userId` lain di isi permintaan | Diabaikan; pinjaman atas akun pemanggil | AC-18 |
| TC-21 | Periksa database setelah kegagalan di tengah transaksi (simulasi galat) | Tidak ada perubahan sebagian | AC-19 |
| TC-22 | Izin kamera ditolak | Penjelasan dan input manual berfungsi | AC-20 |
| TC-23 | Buka lewat HTTP | Pesan HTTPS dan input manual | AC-20 |
| TC-24 | Matikan jaringan setelah menekan Pinjam | Pesan status tidak pasti dan arahan ke Pinjaman Saya | AC-21 |
| TC-25 | Ukur waktu respons | Memenuhi NFR-1 dan NFR-2 | AC-22 |
| TC-26 | Uji di iPhone dan Android | Pemindaian dan pinjam berhasil | AC-23 |
| TC-27 | Uji deadlock: 50 permintaan bersamaan acak | Tidak ada deadlock | AC-24 |

## 18. Acceptance Criteria

| ID | Kriteria | Kebutuhan |
|---|---|---|
| AC-1 | Peminjaman sah membuat pinjaman `ACTIVE` dan eksemplar `BORROWED` dalam satu transaksi | FR-4, FR-6, FR-7, NFR-5 |
| AC-2 | Jatuh tempo = akhir hari ke-7 zona waktu kampus | FR-7, BR-1, BR-2 |
| AC-3 | Pemindaian tanpa konfirmasi tidak mencatat pinjaman | BR-10, FR-3 |
| AC-4 | QR yang bukan kode buku ditolak di browser | FR-2 |
| AC-5 | Kode tidak dikenal menghasilkan 404 | FR-10 |
| AC-6 | Eksemplar yang tidak tersedia ditolak dengan pesan yang tepat | BR-5(b), FR-10, FR-13 |
| AC-7 | Denda belum lunas menghalangi peminjaman | BR-5(c) |
| AC-8 | Pinjaman terlambat menghalangi peminjaman | BR-5(d), BR-4 |
| AC-9 | Batas 3 pinjaman ditegakkan | BR-3, BR-5(e), G-4 |
| AC-10 | Judul yang sama tidak bisa dipinjam dua eksemplar | BR-5(f) |
| AC-11 | Eksemplar yang ditahan tidak bisa dipinjam anggota lain | BR-5(b), G-6 |
| AC-12 | Pemilik reservasi yang masih berlaku bisa meminjam dan reservasinya terpenuhi; yang kedaluwarsa tidak | FR-8, BR-5(b) |
| AC-13 | Eksemplar `LOST` tidak bisa dipinjam | BR-6 |
| AC-14 | Peminjaman bersamaan atas satu eksemplar menghasilkan tepat satu pinjaman | FR-6, BR-7, NFR-4, G-2 |
| AC-15 | Peminjaman bersamaan oleh satu anggota tidak melewati batas | FR-5, NFR-4, G-4 |
| AC-16 | Klik ganda tidak menghasilkan pinjaman ganda | FR-4, NFR-7 |
| AC-17 | Endpoint menolak permintaan tanpa login atau dengan akun tidak aktif | NFR-6 |
| AC-18 | Identitas peminjam selalu dari token | Bagian 15 |
| AC-19 | Kegagalan di tengah proses tidak meninggalkan data setengah jadi | NFR-5 |
| AC-20 | Tanpa kamera atau tanpa HTTPS, input manual tetap bisa dipakai | FR-11, FR-12 |
| AC-21 | Gangguan jaringan tidak memicu pengiriman ulang otomatis dan pengguna diarahkan memeriksa status | NFR-7 |
| AC-22 | Waktu respons memenuhi target | NFR-1, NFR-2 |
| AC-23 | Pemindaian dan peminjaman berjalan di iPhone dan Android | NFR-3, NFR-8 |
| AC-24 | Uji bersamaan tidak menghasilkan deadlock | NFR-9 |

## 19. Definition of Done

- [ ] Semua FR dan NFR terpenuhi, semua AC lolos.
- [ ] Test unit, integrasi, konkurensi, dan frontend lolos.
- [ ] Uji manual TC-1 sampai TC-27 dicatat hasilnya, termasuk di HP asli.
- [ ] Migrasi menyertakan indeks unik parsial `loan_one_active_per_copy`.
- [ ] Aplikasi sudah di-deploy dengan HTTPS untuk uji kamera.
- [ ] Endpoint terdokumentasi di Swagger.

## 20. Dependensi dan Asumsi

**Dependensi:** F-01 dan F-02 (akun aktif dan login); F-10 dan F-11 (eksemplar dan QR); F-13 (pelunasan denda, memengaruhi BR-5(c)); F-08 (reservasi, memengaruhi BR-5(b)); F-05 (menutup pinjaman). Library `html5-qrcode` untuk pemindaian.

**Asumsi**
- Kamera HP dan browser modern mendukung akses kamera lewat HTTPS.
- Anggota memegang buku fisik saat memindai (tidak dapat diverifikasi sistem).
- Zona waktu kampus WITA (perlu dikonfirmasi).

## 21. Risiko dan Rilis

| Risiko | Penanganan |
|---|---|
| QR stiker rusak atau buram | Input manual kode; cetak ulang QR (F-11) |
| Browser iOS membatasi kamera pada konteks tertentu | Uji di Safari iOS; sediakan input manual |
| Deadlock pada beban tinggi | Urutan kunci tetap, transaksi singkat, uji TC-27 |
| Pinjam dari rumah memakai foto QR | Batasan yang diketahui; mitigasi di luar sistem |

**Rilis:** satu tahap, setelah F-10 dan F-11 siap agar ada eksemplar bersticker untuk diuji.

## 22. Keputusan dan Pertanyaan Terbuka

| ID | Soal | Keputusan |
|---|---|---|
| K-1 | Pinjam langsung setelah pindai atau dengan konfirmasi | Dengan konfirmasi lewat pratinjau (BR-10) |
| K-2 | Jatuh tempo | Akhir hari ke-7 zona waktu kampus |
| K-3 | Satu judul dua eksemplar sekaligus | Tidak boleh (BR-5(f)), aturan tambahan |
| K-4 | Pengamanan peminjaman paralel | Kunci baris anggota dan pembaruan bersyarat |
| K-5 | Pengiriman ulang otomatis saat jaringan putus | Tidak dilakukan |
| K-6 | Isi QR | Hanya kode eksemplar |

**Pertanyaan terbuka:** zona waktu kampus yang dipakai (nilai awal WITA) perlu dipastikan.