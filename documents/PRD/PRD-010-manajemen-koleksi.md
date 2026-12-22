# PRD-010 — Manajemen Koleksi

## 1. Informasi Dokumen

| Item | Isi |
|---|---|
| ID | PRD-010 |
| Versi | 0.1 |
| Status | Draf, menunggu pemeriksaan |
| Tanggal | 2026-12-14 |
| Penanggung jawab | [isi nama penanggung jawab] |
| Fitur | F-10 Manajemen koleksi |
| Proses terkait | P-03 Pengelolaan Koleksi dan Pembuatan QR (BPMN P-03) |
| Modul | Koleksi (`admin/books`, `admin/copies`) |
| Aplikasi | `perpustakaan-api`, `perpustakaan-web` |
| Fitur terkait | F-03 Katalog, F-08 Reservasi (antrean), F-11 QR eksemplar, F-14 Buku hilang |

## 2. Ringkasan

Petugas mengelola data koleksi dalam dua tingkat: **judul** (`Book`: judul, penulis, kategori, harga, ISBN) dan **eksemplar fisik** (`BookCopy`: satu per buku nyata di rak, masing-masing punya kode unik yang menjadi isi QR). Petugas dapat menambah dan mengubah judul, menambah eksemplar dalam jumlah banyak sekaligus, dan menghapus data yang salah input. Admin tambahan dapat menghapus (menyembunyikan) dan memulihkan judul. Judul yang pernah dipinjam tidak pernah dihapus permanen.

## 3. Latar Belakang dan Masalah

- Seluruh sirkulasi bergantung pada data koleksi yang benar; judul ganda, kategori tidak konsisten, atau harga kosong mengganggu katalog dan denda buku hilang.
- Buku fisik harus terhubung ke datanya lewat kode eksemplar yang unik dan tidak pernah dipakai ulang.
- Menghapus judul yang sudah punya riwayat pinjaman akan merusak riwayat dan denda.
- Menambah banyak eksemplar satu per satu memakan waktu petugas.
- Eksemplar baru pada judul yang sedang diantre harus langsung melayani antrean.

## 4. Tujuan

| ID | Tujuan | Ukuran berhasil |
|---|---|---|
| G-1 | Data koleksi lengkap dan konsisten | 100% judul memiliki judul, penulis, kategori, dan harga valid |
| G-2 | Kode eksemplar selalu unik | 0 kode ganda; kode tidak pernah dipakai ulang |
| G-3 | Riwayat aman | 0 judul atau eksemplar dengan riwayat pinjaman yang terhapus permanen |
| G-4 | Penambahan cepat | Petugas menambah 20 eksemplar sekaligus dalam satu aksi |
| G-5 | Antrean terlayani | Eksemplar baru pada judul yang diantre langsung ditahan untuk antrean pertama |
| G-6 | Hak akses tepat | Hanya admin yang dapat menghapus dan memulihkan judul |

## 5. Scope

**Dikerjakan**
- Daftar, tambah, ubah judul; hapus (sembunyikan) dan pulihkan judul oleh admin.
- Tambah eksemplar dalam jumlah banyak, lihat daftar eksemplar per judul, hapus eksemplar yang salah input.
- Saran kategori dari kategori yang sudah ada.
- Pembuatan kode eksemplar otomatis berurutan.

**Ditunda**
- Impor koleksi dari CSV atau Excel.
- Unggah sampul buku.
- Penggabungan judul ganda.
- Pemindahan eksemplar ke judul lain.

**Tidak dikerjakan**
- Pembuatan dan cetak QR (F-11).
- Penandaan buku hilang (F-14).
- Lokasi rak.

## 6. Pengguna dan Hak Akses

| Aksi | `STAFF` | `ADMIN` |
|---|---|---|
| Lihat daftar dan detail (`/admin/books*`) | Ya | Ya |
| Tambah dan ubah judul | Ya | Ya |
| Tambah eksemplar, hapus eksemplar salah input | Ya | Ya |
| Hapus (sembunyikan) judul | Tidak | Ya |
| Pulihkan judul | Tidak | Ya |

Anggota tidak memiliki akses (matriks di PRD-002).

## 7. User Story

- **US-1** Sebagai petugas, saya ingin menambah judul baru dengan data lengkap, supaya muncul di katalog.
- **US-2** Sebagai petugas, saya ingin mengubah data judul yang salah, supaya katalog akurat.
- **US-3** Sebagai petugas, saya ingin menambah banyak eksemplar sekaligus dan mendapat kode unik otomatis, supaya cepat dan tidak ada kode ganda.
- **US-4** Sebagai petugas, saya ingin menghapus eksemplar yang salah dibuat, selama belum pernah dipinjam, supaya data bersih.
- **US-5** Sebagai admin, saya ingin menyembunyikan judul yang sudah tidak dipakai tanpa menghapus riwayatnya, supaya riwayat dan denda aman.
- **US-6** Sebagai admin, saya ingin memulihkan judul yang tersembunyi karena salah, supaya tidak perlu input ulang.
- **US-7** Sebagai anggota yang mengantre, saya ingin eksemplar baru langsung ditahan untuk saya, supaya tidak menunggu lama.
- **US-8** Sebagai petugas, saya ingin kategori konsisten, supaya filter katalog rapi.

## 8. Kebutuhan Fungsional

| ID | Kebutuhan | Story |
|---|---|---|
| FR-1 | `GET /admin/books` menampilkan daftar judul dengan pencarian (`q`), filter kategori, filter "tampilkan yang tersembunyi" (hanya admin), paginasi, dan jumlah eksemplar per status | US-1 |
| FR-2 | `POST /admin/books` membuat judul: `title`, `author`, `category`, `price` (wajib); `isbn` (opsional) | US-1 |
| FR-3 | `PATCH /admin/books/:id` mengubah kolom yang dikirim; perubahan `price` tidak memengaruhi denda yang sudah dibuat | US-2 |
| FR-4 | `POST /admin/books/:id/copies` dengan `count` (1 sampai 50) membuat eksemplar berstatus `AVAILABLE`, masing-masing dengan kode berurutan unik `BK-NNNNNN` | US-3 |
| FR-5 | Kode dihasilkan dari urutan (sequence) database dalam satu transaksi sehingga tidak ada kode ganda walau dua petugas menambah bersamaan; kode yang sudah dipakai tidak pernah dipakai ulang walau eksemplar dihapus | US-3 |
| FR-6 | Setelah eksemplar ditambahkan, sistem memanggil `ReservationQueueService.promoteNext` untuk tiap eksemplar baru selama masih ada reservasi `WAITING` untuk judul itu | US-7 |
| FR-7 | `GET /admin/books/:id/copies` menampilkan eksemplar judul: kode, status, jumlah riwayat pinjaman, status cetak QR | US-3 |
| FR-8 | `DELETE /admin/copies/:id` menghapus eksemplar hanya bila belum pernah punya pinjaman dan statusnya `AVAILABLE`; selain itu 409 | US-4 |
| FR-9 | `DELETE /admin/books/:id` (admin) menyembunyikan judul dengan mengisi `deletedAt`; ditolak bila ada eksemplar `BORROWED` atau `RESERVED`, atau reservasi aktif, atau pinjaman `ACTIVE` | US-5 |
| FR-10 | `POST /admin/books/:id/restore` (admin) mengosongkan `deletedAt` | US-6 |
| FR-11 | Tidak ada penghapusan permanen judul atau eksemplar yang memiliki riwayat | US-5 |
| FR-12 | `GET /admin/books/categories/suggest` mengembalikan kategori yang sudah ada untuk saran isian; kategori dirapikan (spasi di tepi dibuang, spasi ganda disatukan) | US-8 |
| FR-13 | Peringatan (bukan penolakan) saat membuat judul yang judul dan penulisnya sama persis dengan judul lain yang aktif: respons memuat `possibleDuplicate: true` dan petugas diminta mengonfirmasi | US-1 |
| FR-14 | Halaman admin: daftar judul, formulir tambah dan ubah, halaman detail dengan tabel eksemplar dan tombol "Tambah eksemplar", dialog konfirmasi untuk hapus | US-1, US-3 |
| FR-15 | Pesan galat validasi per kolom dalam bahasa Indonesia | US-1 |

## 9. Aturan Bisnis

| ID | Aturan |
|---|---|
| BR-1 | `title`: 1 sampai 200 karakter; `author`: 1 sampai 150; `category`: 1 sampai 60; semuanya dirapikan spasinya |
| BR-2 | `price`: bilangan bulat rupiah, 1.000 sampai 50.000.000; wajib karena menjadi dasar denda buku hilang (BR-14 Business Process) |
| BR-3 | `isbn` opsional: setelah tanda hubung dan spasi dibuang harus 10 atau 13 digit; boleh sama pada judul berbeda (edisi) |
| BR-4 | Kode eksemplar berbentuk `BK-` + 6 digit dari urutan database, tidak pernah dipakai ulang |
| BR-5 | Jumlah eksemplar per permintaan: 1 sampai 50 |
| BR-6 | Eksemplar baru berstatus `AVAILABLE` |
| BR-7 | Eksemplar hanya dapat dihapus bila tidak pernah dipinjam dan berstatus `AVAILABLE` |
| BR-8 | Judul yang dihapus hanya disembunyikan (`deletedAt`); tidak muncul di katalog tetapi tetap tampil pada riwayat dan denda yang sudah ada (BR-12 Business Process) |
| BR-9 | Judul hanya boleh disembunyikan bila tidak ada eksemplar `BORROWED` atau `RESERVED`, tidak ada reservasi aktif, dan tidak ada pinjaman `ACTIVE` |
| BR-10 | Eksemplar milik judul yang disembunyikan tidak dapat ditambah atau diubah sampai judul dipulihkan |
| BR-11 | Eksemplar baru pada judul yang memiliki reservasi `WAITING` langsung ditahan untuk antrean pertama |
| BR-12 | Perubahan harga tidak mengubah denda yang sudah dibuat (denda terkunci saat dibuat) |

## 10. Alur

```mermaid
flowchart TD
  A["Petugas membuka /admin/books"] --> B["Tambah judul"]
  B --> C{"Data valid?"}
  C -- tidak --> C1["Galat per kolom"]
  C -- ya --> D{"Judul dan penulis sama dengan yang ada?"}
  D -- ya --> D1["Peringatan, petugas konfirmasi"]
  D -- tidak --> E["Judul tersimpan"]
  D1 --> E
  E --> F["Tambah eksemplar (jumlah N)"]
  F --> G["Kode unik BK-NNNNNN dibuat, status AVAILABLE"]
  G --> H{"Ada reservasi WAITING untuk judul ini?"}
  H -- ya --> I["promoteNext: tahan eksemplar untuk antrean pertama"]
  H -- tidak --> J["Eksemplar siap dipinjam"]
  I --> K["Cetak QR (F-11)"]
  J --> K
```

Proses lengkap per aktor ada di BPMN P-03.

**Contoh penambahan eksemplar:** urutan database terakhir 123; petugas menambah 3 eksemplar → `BK-000124`, `BK-000125`, `BK-000126`. Jika `BK-000125` dihapus karena salah input, eksemplar berikutnya tetap `BK-000127`.

## 11. Data dan API

```prisma
model Book {
  id        String    @id @default(uuid())
  title     String
  author    String
  category  String
  isbn      String?
  price     Int
  deletedAt DateTime?
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
  copies    BookCopy[]
  @@index([category])
  @@index([deletedAt])
}
```
`BookCopy` dan enumnya sudah didefinisikan di PRD-004. Kode eksemplar memakai sequence PostgreSQL: `CREATE SEQUENCE book_copy_code_seq;` dan nilai diambil dengan `SELECT nextval('book_copy_code_seq')` di dalam transaksi, lalu diformat `BK-%06d`.

| Method | Path | Isi | Akses |
|---|---|---|---|
| GET | `/admin/books` | Daftar judul | `STAFF`, `ADMIN` |
| POST | `/admin/books` | Tambah judul | `STAFF`, `ADMIN` |
| GET | `/admin/books/:id` | Detail judul | `STAFF`, `ADMIN` |
| PATCH | `/admin/books/:id` | Ubah judul | `STAFF`, `ADMIN` |
| DELETE | `/admin/books/:id` | Sembunyikan judul | `ADMIN` |
| POST | `/admin/books/:id/restore` | Pulihkan judul | `ADMIN` |
| POST | `/admin/books/:id/copies` | Tambah eksemplar | `STAFF`, `ADMIN` |
| GET | `/admin/books/:id/copies` | Daftar eksemplar judul | `STAFF`, `ADMIN` |
| DELETE | `/admin/copies/:id` | Hapus eksemplar salah input | `STAFF`, `ADMIN` |
| GET | `/admin/books/categories/suggest` | Saran kategori | `STAFF`, `ADMIN` |

**`POST /admin/books`** — permintaan:
```json
{ "title": "Basis Data Lanjut", "author": "A. Pratama",
  "category": "Teknologi Informasi", "price": 85000, "isbn": "978-602-0000-00-0" }
```
Respons `201`: `{ "book": { "id": "7a1f...", ... }, "possibleDuplicate": false }`. Jika `possibleDuplicate` true karena judul dan penulis sama, server menolak dengan `409 POSSIBLE_DUPLICATE` kecuali permintaan membawa `"confirmDuplicate": true`.

**`POST /admin/books/:id/copies`** — permintaan `{ "count": 3 }`, respons `201`:
```json
{ "copies": [ { "id": "k1...", "code": "BK-000124", "status": "AVAILABLE" },
              { "id": "k2...", "code": "BK-000125", "status": "AVAILABLE" },
              { "id": "k3...", "code": "BK-000126", "status": "AVAILABLE" } ],
  "reservationsServed": 1 }
```
`reservationsServed` = jumlah reservasi yang langsung dilayani eksemplar baru.

Galat umum: `400 VALIDATION_FAILED` (dengan `errors` per kolom), `404 BOOK_NOT_FOUND`, `403`, `409` dengan `code`: `POSSIBLE_DUPLICATE`, `BOOK_IN_USE` (tidak bisa disembunyikan), `COPY_HAS_HISTORY`, `COPY_NOT_AVAILABLE`, `BOOK_DELETED` (judul tersembunyi), `BOOK_NOT_DELETED` (pulihkan judul yang tidak tersembunyi).

**Konfigurasi:** tidak ada tambahan. Pembatasan kode: maksimal `BK-999999`; setelah itu perlu perubahan format (di luar scope).

## 12. Tampilan

**`/admin/books`**
- Kolom pencarian, filter kategori, tombol **Tambah Judul**; admin juga melihat toggle "Tampilkan yang tersembunyi".
- Tabel: judul, penulis, kategori, harga, jumlah eksemplar (total, tersedia, dipinjam, ditahan, hilang), tindakan (Detail, Ubah, Hapus untuk admin).
- Paginasi; keadaan memuat, kosong, dan gagal.

**Formulir judul (halaman atau dialog)**
- Kolom: judul, penulis, kategori (dengan saran dari yang ada), harga (format ribuan), ISBN opsional.
- Galat per kolom. Dialog peringatan duplikat: "Judul dan penulis ini sudah ada. Tetap simpan?"

**`/admin/books/[id]`**
- Informasi judul dan tombol Ubah.
- Tabel eksemplar: kode, status, jumlah pinjaman, status cetak QR, tombol Hapus (hanya bila diizinkan, selain itu nonaktif dengan alasan).
- Tombol **Tambah Eksemplar** membuka dialog jumlah (1 sampai 50) dan setelah sukses menawarkan "Cetak QR eksemplar baru" (F-11).
- Dialog konfirmasi untuk hapus judul dan eksemplar yang menjelaskan konsekuensinya.

Dapat dipakai di laptop dan HP petugas.

## 13. Kasus Tidak Normal

| Kasus | Perilaku |
|---|---|
| Judul, penulis, atau kategori kosong | 400 pada kolom terkait |
| Harga bukan bilangan bulat, di bawah 1.000, atau di atas 50.000.000 | 400 |
| ISBN dengan panjang salah atau berisi huruf | 400 |
| Judul dan penulis sama dengan yang sudah ada | 409 `POSSIBLE_DUPLICATE` sampai dikonfirmasi |
| `count` 0, lebih dari 50, atau bukan angka | 400 |
| Menambah eksemplar pada judul tersembunyi | 409 `BOOK_DELETED` |
| Dua petugas menambah eksemplar bersamaan | Kode tetap unik dan berurutan per transaksi |
| Gagal di tengah penambahan banyak eksemplar | Semua dibatalkan; tidak ada eksemplar sebagian |
| Hapus eksemplar yang pernah dipinjam | 409 `COPY_HAS_HISTORY` |
| Hapus eksemplar yang sedang dipinjam atau ditahan | 409 `COPY_NOT_AVAILABLE` |
| Sembunyikan judul yang sedang dipinjam atau punya reservasi aktif | 409 `BOOK_IN_USE` dengan ringkasan penyebab |
| Petugas (bukan admin) menghapus atau memulihkan judul | 403 |
| Pulihkan judul yang tidak tersembunyi | 409 `BOOK_NOT_DELETED` |
| Eksemplar baru ditambahkan saat ada 3 reservasi `WAITING` dan petugas menambah 2 | Dua reservasi tertua `READY`, satu tetap `WAITING` |
| Kategori dengan spasi ganda atau huruf berbeda ("teknologi  informasi") | Dirapikan spasinya; saran menampilkan kategori yang ada agar konsisten |
| Judul tersembunyi masih punya pinjaman di riwayat | Riwayat tetap menampilkan judulnya |

## 14. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan | Target |
|---|---|---|---|
| NFR-1 | Performa | `GET /admin/books` pada 5.000 judul | ≤ 500 ms p95 |
| NFR-2 | Performa | Menambah 50 eksemplar | ≤ 2 detik |
| NFR-3 | Integritas | Pembuatan eksemplar banyak dan promosi antrean | Satu transaksi |
| NFR-4 | Keunikan | Kode eksemplar | 0 duplikat walau permintaan paralel; indeks unik di database |
| NFR-5 | Keamanan | Peran diperiksa pada setiap endpoint (PRD-002) | `ADMIN` untuk hapus dan pulihkan |
| NFR-6 | Integritas data | Tidak ada penghapusan permanen yang memiliki riwayat | 0 |
| NFR-7 | Aksesibilitas | Formulir dan tabel dapat dipakai dengan keyboard dan layar 360 px | Lolos pemeriksaan manual |
| NFR-8 | Validasi | Validasi dilakukan di server dan, untuk kenyamanan, di browser | Server adalah penentu |

## 15. Keamanan dan Privasi

| Ancaman | Penanganan |
|---|---|
| Anggota atau petugas melampaui haknya | Penjaga peran pada tiap endpoint; hapus dan pulihkan hanya `ADMIN` |
| Injeksi lewat kolom teks | Validasi panjang dan Prisma terparameter; keluaran di-escape saat ditampilkan |
| Merusak riwayat dengan menghapus data | Hanya soft delete; penghapusan eksemplar hanya yang tidak punya riwayat |
| Memalsukan harga untuk memengaruhi denda | Hanya petugas dan admin yang dapat mengubah harga; denda lama terkunci |
| Kode eksemplar ditebak | Kode berurutan bersifat publik pada stiker; tidak memberi akses selain meminjam yang tetap dibatasi aturan |

**Privasi:** data koleksi tidak berisi data pribadi.

## 16. Pemantauan dan Logging

| Kejadian | Isi log |
|---|---|
| Judul dibuat, diubah, disembunyikan, dipulihkan | ID judul, ID petugas atau admin |
| Eksemplar ditambah | ID judul, jumlah, rentang kode |
| Eksemplar dihapus | ID eksemplar, ID petugas |

Log ini menjadi jejak sederhana siapa mengubah apa; audit log terpisah ditunda.

## 17. Strategi Pengujian dan Test Case

| Tingkat | Cakupan |
|---|---|
| Unit backend | Validasi kolom, normalisasi kategori dan ISBN, pembentuk kode, aturan hapus |
| Integrasi API | Seluruh endpoint, peran, soft delete, promosi antrean |
| Konkurensi | Dua petugas menambah eksemplar bersamaan |
| Unit frontend | Formulir, dialog konfirmasi |

| ID | Skenario | Hasil yang diharapkan | AC |
|---|---|---|---|
| TC-1 | Tambah judul dengan data valid | 201; judul tampil di katalog | AC-1 |
| TC-2 | Kolom wajib kosong, harga 500, ISBN 9 digit | 400 per kolom | AC-2 |
| TC-3 | Tambah judul dengan judul dan penulis yang sama | 409 `POSSIBLE_DUPLICATE`; berhasil setelah `confirmDuplicate` | AC-3 |
| TC-4 | Ubah harga judul yang sudah punya denda | Denda lama tidak berubah | AC-4 |
| TC-5 | Tambah 3 eksemplar | Tiga kode berurutan unik berstatus `AVAILABLE` | AC-5 |
| TC-6 | Dua petugas menambah 5 eksemplar bersamaan | 10 kode unik, tanpa duplikat | AC-6 |
| TC-7 | Tambah 0, 51, dan "abc" eksemplar | 400 | AC-7 |
| TC-8 | Simulasi galat di tengah penambahan | Tidak ada eksemplar sebagian | AC-8 |
| TC-9 | Tambah eksemplar saat 3 reservasi `WAITING` (tambah 2) | Dua reservasi `READY`, satu `WAITING` | AC-9 |
| TC-10 | Hapus eksemplar baru yang belum pernah dipinjam | 204; kode tidak dipakai ulang pada penambahan berikutnya | AC-10 |
| TC-11 | Hapus eksemplar yang pernah dipinjam atau sedang dipinjam | 409 | AC-10 |
| TC-12 | Admin menyembunyikan judul tanpa pinjaman aktif | `deletedAt` terisi; hilang dari katalog; riwayat tetap | AC-11 |
| TC-13 | Sembunyikan judul yang sedang dipinjam atau punya reservasi aktif | 409 `BOOK_IN_USE` | AC-12 |
| TC-14 | Petugas menyembunyikan dan memulihkan judul | 403 | AC-13 |
| TC-15 | Admin memulihkan judul | Tampil kembali di katalog | AC-14 |
| TC-16 | Tambah eksemplar pada judul tersembunyi | 409 `BOOK_DELETED` | AC-15 |
| TC-17 | Saran kategori | Kategori yang ada tampil tanpa duplikat | AC-16 |
| TC-18 | Anggota memanggil endpoint | 403 | AC-13 |
| TC-19 | Ukur waktu respons | Memenuhi NFR-1 dan NFR-2 | AC-17 |
| TC-20 | Hapus eksemplar lalu tambah baru | Kode baru melanjutkan urutan | AC-10 |

## 18. Acceptance Criteria

| ID | Kriteria | Kebutuhan |
|---|---|---|
| AC-1 | Judul valid tersimpan dan muncul di katalog | FR-2 |
| AC-2 | Data tidak valid ditolak dengan galat per kolom | BR-1, BR-2, BR-3, FR-15 |
| AC-3 | Judul ganda memerlukan konfirmasi | FR-13 |
| AC-4 | Perubahan harga tidak memengaruhi denda lama | FR-3, BR-12 |
| AC-5 | Eksemplar baru memiliki kode berurutan unik dan berstatus `AVAILABLE` | FR-4, BR-4, BR-6 |
| AC-6 | Penambahan bersamaan tidak menghasilkan kode ganda | FR-5, NFR-4, G-2 |
| AC-7 | Jumlah eksemplar di luar 1 sampai 50 ditolak | BR-5 |
| AC-8 | Kegagalan tidak menyisakan eksemplar sebagian | NFR-3 |
| AC-9 | Eksemplar baru melayani antrean reservasi | FR-6, BR-11, G-5 |
| AC-10 | Eksemplar hanya dapat dihapus bila belum pernah dipinjam; kode tidak dipakai ulang | FR-8, BR-4, BR-7 |
| AC-11 | Judul yang disembunyikan hilang dari katalog tetapi riwayat tetap | FR-9, BR-8, G-3 |
| AC-12 | Judul yang sedang dipakai tidak dapat disembunyikan | BR-9 |
| AC-13 | Hanya admin yang dapat menyembunyikan dan memulihkan; anggota tidak punya akses | NFR-5, G-6 |
| AC-14 | Judul dapat dipulihkan | FR-10 |
| AC-15 | Judul tersembunyi tidak dapat diberi eksemplar baru | BR-10 |
| AC-16 | Saran kategori menampilkan kategori yang ada | FR-12 |
| AC-17 | Waktu respons memenuhi target | NFR-1, NFR-2 |

## 19. Definition of Done

- [ ] Semua FR dan NFR terpenuhi, semua AC lolos.
- [ ] Test unit, integrasi, konkurensi, dan frontend lolos.
- [ ] Uji manual TC-1 sampai TC-20 dicatat hasilnya.
- [ ] Sequence `book_copy_code_seq` dibuat di migrasi.
- [ ] Promosi antrean terhubung dengan `ReservationQueueService` (PRD-008).
- [ ] Data awal (seed) berisi contoh 15 sampai 20 judul untuk demo.
- [ ] Endpoint terdokumentasi di Swagger.

## 20. Dependensi dan Asumsi

**Dependensi:** F-02 (peran), F-08 (`promoteNext`), F-11 (cetak QR setelah menambah eksemplar), F-14 (penandaan hilang menggunakan harga), F-03 (katalog membaca data ini).

**Asumsi**
- Jumlah koleksi di kisaran ribuan eksemplar; format kode 6 digit cukup.
- Petugas memasukkan data buku secara manual; impor massal ditunda.
- Satu buku fisik sama dengan satu eksemplar dengan satu stiker QR.

## 21. Risiko dan Rilis

| Risiko | Penanganan |
|---|---|
| Data kategori tidak konsisten | Saran kategori dan perapian spasi; penyeragaman lanjutan di luar scope |
| Salah input harga | Harga dapat diubah; denda lama tidak ikut berubah, sehingga ada risiko selisih yang diterima |
| Petugas tidak sengaja menyembunyikan judul | Hanya admin; pemulihan tersedia |
| Kode eksemplar terlewat bila transaksi gagal | Urutan database boleh berlubang; kode tidak harus tanpa celah, hanya unik |

**Rilis:** satu tahap, lebih dulu dari F-03, F-04, dan F-11 karena menyediakan datanya.

## 22. Keputusan dan Pertanyaan Terbuka

| ID | Soal | Keputusan |
|---|---|---|
| K-1 | Penghapusan judul | Soft delete oleh admin; tidak ada hapus permanen |
| K-2 | Penghapusan eksemplar | Hanya yang belum pernah dipinjam |
| K-3 | Penghasil kode | Sequence database, `BK-` + 6 digit, tidak dipakai ulang |
| K-4 | Judul ganda | Peringatan dan konfirmasi, bukan larangan |
| K-5 | Harga | Wajib, bilangan bulat rupiah |
| K-6 | Impor CSV | Ditunda |

Tidak ada pertanyaan terbuka.