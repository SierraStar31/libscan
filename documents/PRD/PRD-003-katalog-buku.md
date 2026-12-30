# PRD-003 — Katalog Buku

## 1. Informasi Dokumen

| Item | Isi |
|---|---|
| ID | PRD-003 |
| Versi | 0.1 |
| Status | Draf, menunggu pemeriksaan |
| Tanggal | 2026-12-14 |
| Penanggung jawab | [isi nama penanggung jawab] |
| Fitur | F-03 Katalog buku |
| Proses terkait | Pendukung P-04 (memilih buku) dan P-07 (mereservasi); tidak punya diagram BPMN sendiri |
| Modul | Koleksi (`books`) |
| Aplikasi | `perpustakaan-api`, `perpustakaan-web` |
| Fitur terkait | F-04 Peminjaman, F-08 Reservasi, F-10 Manajemen koleksi |

## 2. Ringkasan

Katalog adalah pintu masuk anggota ke koleksi perpustakaan. Pengguna dapat mencari buku berdasarkan judul, penulis, atau ISBN, menyaring berdasarkan kategori dan ketersediaan, lalu membuka halaman detail yang menampilkan berapa eksemplar yang tersedia, sedang dipinjam, atau ditahan, dan berapa orang yang mengantre. Katalog **dapat dibuka tanpa login**; tindakan seperti reservasi baru meminta login.

## 3. Latar Belakang dan Masalah

- Anggota tidak tahu apakah sebuah buku ada dan tersedia tanpa bertanya ke petugas atau mengecek rak satu per satu.
- Tanpa informasi ketersediaan dan antrean, anggota tidak tahu kapan perlu mereservasi.
- Katalog juga dipakai calon anggota untuk melihat koleksi sebelum mendaftar.

## 4. Tujuan

| ID | Tujuan | Ukuran berhasil |
|---|---|---|
| G-1 | Menemukan buku dengan cepat | Pencarian mengembalikan hasil ≤ 500 ms p95 pada 5.000 judul |
| G-2 | Ketersediaan akurat | Jumlah tersedia, dipinjam, dan ditahan pada katalog sama dengan data eksemplar sebenarnya |
| G-3 | Buku yang sudah dihapus tidak muncul | 0 judul terhapus tampil di katalog |
| G-4 | Mudah dipakai di HP | Semua fungsi katalog dapat dipakai pada layar 360 px |
| G-5 | Arah tindakan jelas | Setiap halaman detail menunjukkan tindakan yang boleh dilakukan pengguna (pinjam, reservasi, atau tidak ada) beserta alasannya |

## 5. Scope

**Dikerjakan**
- Daftar buku dengan pencarian, filter kategori, filter ketersediaan, pengurutan, dan paginasi.
- Halaman detail buku beserta ketersediaan per status dan jumlah antrean reservasi.
- Daftar kategori untuk filter.
- Tombol Reservasi pada detail buku (aksi reservasi sendiri dikerjakan di F-08).

**Ditunda**
- Sampul buku (gambar), sinopsis, dan ulasan.
- Pencarian toleran salah ketik (fuzzy) dan indeks pencarian teks penuh.
- Penyimpanan favorit atau daftar bacaan.

**Tidak dikerjakan**
- Menampilkan lokasi rak.
- Rekomendasi buku.
- Mengubah data buku (F-10).

## 6. Pengguna dan Hak Akses

Pengguna: semua orang, termasuk yang belum login. `GET /books*` bersifat publik. Tombol Reservasi memerlukan login dan hanya berfungsi untuk akun `ACTIVE`; pengguna yang belum login diarahkan ke `/login?next=<halaman buku>`.

## 7. User Story

- **US-1** Sebagai anggota, saya ingin mencari buku berdasarkan judul, penulis, atau ISBN, supaya cepat menemukan yang saya butuhkan.
- **US-2** Sebagai anggota, saya ingin menyaring berdasarkan kategori dan hanya yang tersedia, supaya tidak membuang waktu pada buku yang sedang dipinjam.
- **US-3** Sebagai anggota, saya ingin melihat berapa eksemplar yang tersedia dan berapa orang yang mengantre, supaya tahu apakah harus meminjam atau mereservasi.
- **US-4** Sebagai anggota yang buku incarannya habis, saya ingin langsung bisa mereservasi dari halaman detail, supaya tidak perlu mencari menu lain.
- **US-5** Sebagai calon anggota, saya ingin melihat koleksi tanpa harus login, supaya bisa menilai perpustakaan ini bermanfaat.
- **US-6** Sebagai petugas, saya ingin buku yang sudah dihapus tidak tampil di katalog, supaya anggota tidak mencari buku yang sudah tidak ada.

## 8. Kebutuhan Fungsional

| ID | Kebutuhan | Story |
|---|---|---|
| FR-1 | Halaman `/books` menampilkan daftar judul dalam bentuk kartu atau baris: judul, penulis, kategori, dan label ketersediaan | US-1 |
| FR-2 | Pencarian tidak peka huruf besar-kecil pada judul, penulis, dan ISBN (ISBN dicocokkan tanpa tanda hubung) | US-1 |
| FR-3 | Filter kategori (satu pilihan) dan filter "Hanya yang tersedia" | US-2 |
| FR-4 | Pengurutan: judul A-Z (awal), judul Z-A, terbaru ditambahkan | US-1 |
| FR-5 | Paginasi: 12 judul per halaman (maksimal 100); jumlah total hasil ditampilkan | US-1 |
| FR-6 | Label ketersediaan per judul: "Tersedia" (minimal satu eksemplar tersedia), "Sedang dipinjam" (tidak ada yang tersedia tetapi ada yang dipinjam atau ditahan), "Tidak tersedia" (tidak ada eksemplar yang beredar) | US-3 |
| FR-7 | Halaman `/books/[id]` menampilkan judul, penulis, kategori, ISBN, jumlah total eksemplar yang beredar, jumlah tersedia, dipinjam, dan ditahan, serta jumlah antrean reservasi | US-3 |
| FR-8 | Bagian tindakan pada detail: bila ada yang tersedia, petunjuk "Ambil bukunya di rak lalu pindai QR di tab Pindai"; bila tidak ada yang tersedia, tombol Reservasi; bila tidak ada eksemplar beredar, tidak ada tombol | US-4 |
| FR-9 | Tombol Reservasi dinonaktifkan dengan alasan yang jelas jika pengguna sudah mereservasi judul itu, sedang meminjam judul itu, sudah mencapai batas reservasi, atau punya denda atau pinjaman terlambat. Status tombol dihitung server saat login | US-4 |
| FR-10 | Judul yang sudah dihapus (`deletedAt` terisi) tidak muncul di daftar dan detailnya membalas 404 | US-6 |
| FR-11 | `GET /books/categories` mengembalikan daftar kategori unik (`category`, `count`) untuk dipakai sebagai filter | US-2 |
| FR-12 | Keadaan kosong: "Tidak ada buku yang cocok" dengan tombol Hapus filter; keadaan memuat memakai kerangka (skeleton); keadaan gagal punya tombol Coba lagi | US-1 |
| FR-13 | Pencarian dan filter tercermin pada URL (`?q=&category=&available=&page=`) agar bisa dibagikan dan tombol Kembali berfungsi | US-1 |

## 9. Aturan Bisnis

| ID | Aturan |
|---|---|
| BR-1 | Eksemplar berstatus `LOST` tidak dihitung sebagai eksemplar yang beredar |
| BR-2 | Jumlah tersedia = eksemplar `AVAILABLE`; dipinjam = `BORROWED`; ditahan = `RESERVED` |
| BR-3 | Judul dihitung "Tersedia" bila ada minimal satu eksemplar `AVAILABLE` |
| BR-4 | Jumlah antrean = reservasi `WAITING` untuk judul itu |
| BR-5 | Judul yang `deletedAt`-nya terisi disembunyikan dari katalog (BR-12 Business Process) |
| BR-6 | Katalog tidak menampilkan data pribadi anggota (siapa yang meminjam atau mengantre) |
| BR-7 | Pencarian hanya pada judul, penulis, dan ISBN; kategori memakai filter terpisah |

## 10. Alur

```mermaid
flowchart TD
  A["Pengguna membuka /books"] --> B["Ketik kata kunci atau pilih filter"]
  B --> C["Daftar hasil dengan label ketersediaan"]
  C --> D["Buka detail buku"]
  D --> E{"Ada eksemplar tersedia?"}
  E -- ya --> F["Petunjuk: ambil di rak, pindai QR (F-04)"]
  E -- tidak --> G{"Ada eksemplar beredar?"}
  G -- ya --> H{"Sudah login?"}
  H -- tidak --> H1["Arahkan ke login, kembali ke detail"]
  H -- ya --> I["Tombol Reservasi (F-08)"]
  G -- tidak --> J["Tidak ada tindakan"]
```

**Contoh label ketersediaan**

| Eksemplar | Label |
|---|---|
| 2 `AVAILABLE`, 1 `BORROWED` | Tersedia (2 dari 3) |
| 0 `AVAILABLE`, 2 `BORROWED`, 1 `RESERVED` | Sedang dipinjam (antre: 1) |
| 3 `LOST` | Tidak tersedia |
| Belum punya eksemplar | Tidak tersedia |

## 11. Data dan API

Tabel yang dipakai: `Book` dan `BookCopy`. Kolom yang relevan:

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
  copies    BookCopy[]
  @@index([category])
  @@index([deletedAt])
}
```

| Method | Path | Isi | Akses |
|---|---|---|---|
| GET | `/books` | Daftar dengan pencarian dan filter | Publik |
| GET | `/books/:id` | Detail dan ketersediaan | Publik (informasi tindakan tambahan bila login) |
| GET | `/books/categories` | Daftar kategori dan jumlahnya | Publik |

**`GET /books`** — parameter: `q`, `category`, `availableOnly` (`true`), `sort` (`title_asc` | `title_desc` | `newest`), `page` (mulai 1), `limit` (1 sampai 100, awal 12).

Respons `200`:
```json
{
  "data": [
    { "id": "7a1f...", "title": "Basis Data Lanjut", "author": "A. Pratama",
      "category": "Teknologi Informasi", "isbn": "9786020000000",
      "total": 3, "available": 2, "borrowed": 1, "reserved": 0, "lost": 0,
      "waiting": 0 }
  ],
  "meta": { "page": 1, "limit": 12, "total": 87, "totalPages": 8 }
}
```

**`GET /books/:id`**
```json
{
  "id": "7a1f...", "title": "Basis Data Lanjut", "author": "A. Pratama",
  "category": "Teknologi Informasi", "isbn": "9786020000000",
  "price": 85000,
  "copies": [ { "id": "c1a2...", "code": "BK-000123", "status": "AVAILABLE" } ],
  "total": 3, "available": 2, "borrowed": 1, "reserved": 0, "lost": 0,
  "waiting": 0
}
```
Halaman detail menyusun sendiri tombol tindakannya dari angka `available`/`waiting` dan dari hasil `GET /reservations/eligibility/:bookId`; tidak ada bidang `action` di respons. Tidak ada tombol "Pinjam" di halaman detail: peminjaman selalu lewat pemindai QR di `/scan`, jadi tombolnya berbunyi "Buka halaman Pindai". Galat: `404 NOT_FOUND`, `400` untuk parameter tidak valid.

**`GET /books/categories`** → `[{ "category": "Teknologi Informasi", "count": 24 }, ...]`

Pencarian memakai `ILIKE` PostgreSQL pada tiga kolom dengan parameter yang di-binding (bukan penyambungan string). Perhitungan jumlah eksemplar dilakukan dalam satu kueri teragregasi untuk satu halaman, bukan satu kueri per judul.

## 12. Tampilan

**`/books`**
- Kolom pencarian di atas, filter Kategori dan toggle "Hanya yang tersedia", pilihan urutan.
- Kartu buku: judul, penulis, kategori, label ketersediaan berwarna (hijau "Tersedia (2 dari 5)", kuning "Sedang dipinjam (antre: 3)", abu-abu "Tidak tersedia"). Angka eksemplar dan panjang antrean ditampilkan langsung di label.
- Paginasi di bawah; jumlah hasil di atas daftar.
- Keadaan memuat (kerangka), kosong, dan gagal.

**`/books/[id]`**
- Informasi buku, rincian ketersediaan (tersedia, dipinjam, ditahan, hilang), jumlah antrean.
- Kotak tindakan (Buka halaman Pindai / Reservasi) yang aktif-nonaktif sesuai `available` dan hasil `GET /reservations/eligibility/:bookId`.
- Tautan kembali ke hasil pencarian sebelumnya.

Tampilan responsif dari 360 px; kartu satu kolom di HP, tiga kolom di layar lebar.

## 13. Kasus Tidak Normal

| Kasus | Perilaku |
|---|---|
| Kata kunci kosong | Menampilkan semua judul |
| Kata kunci berisi karakter khusus (`%`, `_`, `'`) | Diperlakukan sebagai teks biasa; tidak merusak kueri |
| Kata kunci sangat panjang (lebih dari 100 karakter) | 400 |
| `page` melebihi halaman terakhir | Daftar kosong dengan `meta` yang benar |
| `limit` di luar 1-48 atau `sort` tidak dikenal | 400 |
| ID bukan UUID | 400 |
| ID tidak ada atau judul sudah dihapus | 404 |
| Judul tanpa eksemplar | Label "Tidak tersedia", tanpa tombol |
| Eksemplar berubah status saat halaman terbuka | Data terbaru muncul saat dimuat ulang; aksi pinjam dan reservasi tetap divalidasi ulang di server |
| Pengguna belum login menekan Reservasi | Diarahkan ke login lalu kembali ke detail |
| Kategori hanya dimiliki judul yang semuanya sudah dihapus | Kategori tidak tampil |

## 14. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan | Target |
|---|---|---|---|
| NFR-1 | Performa | `GET /books` pada 5.000 judul dan 20.000 eksemplar | ≤ 500 ms p95 |
| NFR-2 | Performa | `GET /books/:id` | ≤ 300 ms p95 |
| NFR-3 | Performa | Halaman `/books` selesai tampil | ≤ 2 detik pada jaringan seluler biasa |
| NFR-4 | Keamanan | Kueri pencarian aman dari injeksi SQL | Semua masukan di-binding sebagai parameter |
| NFR-5 | Privasi | Respons publik tidak memuat data anggota | 0 data pribadi |
| NFR-6 | Integritas | Endpoint hanya membaca | 0 baris ditulis |
| NFR-7 | Keandalan | Satu bagian halaman gagal dimuat | Ada pesan dan tombol coba lagi |
| NFR-8 | Aksesibilitas | Dapat dipakai dengan keyboard dan pembaca layar, 360 px ke atas | Lolos pemeriksaan manual |
| NFR-9 | Pembatasan | Endpoint publik dibatasi 60 permintaan per menit per IP | Kelebihan ditolak 429 |

## 15. Keamanan dan Privasi

| Ancaman | Penanganan |
|---|---|
| Injeksi SQL lewat kolom pencarian | Prisma dengan parameter ter-bind; untuk `ILIKE` mentah memakai `Prisma.sql` dengan pembatas karakter khusus (NFR-4) |
| Pengambilan data massal oleh bot | Pembatasan 120 permintaan per menit per IP (pembatas global) dan batas `limit` maksimal 100 |
| Kebocoran data anggota | Katalog hanya menampilkan jumlah, bukan identitas peminjam atau pengantre (BR-6) |
| Menampilkan buku terhapus | Filter `deletedAt` pada semua kueri dan 404 pada detail (FR-10) |

**Privasi:** tidak ada data pribadi yang dikumpulkan atau ditampilkan.

## 16. Pemantauan dan Logging

Log permintaan biasa (method, path, status, durasi). Diperhatikan: waktu respons `GET /books` (NFR-1) dan lonjakan 429 dari satu IP. Tidak ada alert baru.

## 17. Strategi Pengujian dan Test Case

| Tingkat | Cakupan |
|---|---|
| Unit backend | Penyusun kueri pencarian dan hitungan eksemplar per judul |
| Integrasi API | Pencarian, filter, urutan, paginasi, buku terhapus, judul tanpa eksemplar |
| Unit frontend | Sinkronisasi URL dan filter, keadaan kosong/memuat/gagal |
| Manual | Tampilan di HP, navigasi keyboard, tombol reservasi untuk berbagai keadaan pengguna |

| ID | Skenario | Hasil yang diharapkan | AC |
|---|---|---|---|
| TC-1 | Buka `/books` tanpa login | Daftar tampil; tidak diminta login | AC-1 |
| TC-2 | Cari "basis" (huruf kecil) untuk judul "Basis Data" | Judul ditemukan | AC-2 |
| TC-3 | Cari nama penulis dan ISBN (dengan dan tanpa tanda hubung) | Ditemukan | AC-2 |
| TC-4 | Pilih kategori dan "Hanya yang tersedia" | Hanya judul sesuai | AC-3 |
| TC-5 | Ganti urutan | Urutan berubah sesuai | AC-4 |
| TC-6 | 30 judul dengan `limit` 12 | Tiga halaman; `meta` benar | AC-5 |
| TC-7 | Data contoh bagian 10 | Label sesuai tabel contoh | AC-6 |
| TC-8 | Eksemplar `LOST` ditambahkan | Tidak ikut dihitung | AC-7 |
| TC-9 | Buka detail judul dengan campuran status | Hitungan tersedia, dipinjam, ditahan benar; jumlah antrean benar | AC-8 |
| TC-10 | Hapus judul (soft delete) lalu cari dan buka detail | Tidak muncul; detail 404 | AC-9 |
| TC-11 | Detail untuk anggota yang sudah mereservasi, yang sedang meminjam, yang kena denda | `RESERVE_DISABLED` dengan alasan masing-masing | AC-10 |
| TC-12 | Detail tanpa login pada judul yang tidak tersedia | `LOGIN_REQUIRED`; tombol mengarah ke login | AC-11 |
| TC-13 | Kata kunci berisi `%`, `_`, `'` | Tidak error; diperlakukan sebagai teks | AC-12 |
| TC-14 | `limit=100`, `sort=abc`, ID bukan UUID | 400 | AC-13 |
| TC-15 | `GET /books/categories` | Kategori dengan jumlah benar; kategori judul terhapus tidak tampil | AC-14 |
| TC-16 | Ukur waktu respons pada 5.000 judul | ≤ 500 ms p95 | AC-15 |
| TC-17 | Periksa respons publik | Tidak memuat data anggota | AC-16 |
| TC-18 | 61 permintaan per menit dari satu IP | Permintaan ke-61 429 | AC-17 |
| TC-19 | Salin URL hasil pencarian ke tab baru | Filter dan halaman sama | AC-18 |
| TC-20 | Buka katalog di 360 px dan dengan keyboard | Semua fungsi terjangkau | AC-19 |
| TC-21 | Putuskan jaringan saat memuat | Pesan gagal dan tombol Coba lagi | AC-20 |

## 18. Acceptance Criteria

| ID | Kriteria | Kebutuhan |
|---|---|---|
| AC-1 | Katalog dapat dibuka tanpa login | FR-1, US-5 |
| AC-2 | Pencarian pada judul, penulis, dan ISBN tidak peka huruf besar-kecil | FR-2, BR-7 |
| AC-3 | Filter kategori dan ketersediaan bekerja dan dapat digabung | FR-3 |
| AC-4 | Pengurutan bekerja | FR-4 |
| AC-5 | Paginasi dan jumlah total benar | FR-5 |
| AC-6 | Label ketersediaan sesuai aturan | FR-6, BR-3 |
| AC-7 | Eksemplar `LOST` tidak dihitung | BR-1 |
| AC-8 | Detail menampilkan hitungan dan antrean yang benar | FR-7, BR-2, BR-4, G-2 |
| AC-9 | Judul terhapus tidak tampil dan detailnya 404 | FR-10, BR-5, G-3 |
| AC-10 | Tombol Reservasi dinonaktifkan dengan alasan yang benar | FR-9, G-5 |
| AC-11 | Pengguna belum login diarahkan ke login lalu kembali | FR-8, US-4 |
| AC-12 | Karakter khusus pada pencarian aman | NFR-4 |
| AC-13 | Parameter tidak valid ditolak 400 | FR-5 |
| AC-14 | Daftar kategori benar | FR-11 |
| AC-15 | `GET /books` ≤ 500 ms p95 pada 5.000 judul | NFR-1, G-1 |
| AC-16 | Respons publik bebas data anggota | NFR-5, BR-6 |
| AC-17 | Pembatasan laju endpoint publik bekerja | NFR-9 |
| AC-18 | Filter tercermin pada URL | FR-13 |
| AC-19 | Dapat dipakai di 360 px dan dengan keyboard | NFR-8, G-4 |
| AC-20 | Kegagalan memuat memunculkan pesan dan tombol coba lagi | FR-12, NFR-7 |

## 19. Definition of Done

- [ ] Semua FR dan NFR terpenuhi, semua AC lolos.
- [ ] Test backend dan frontend lolos.
- [ ] Uji manual TC-1 sampai TC-21 dicatat hasilnya.
- [ ] Indeks `Book(category)` dan `Book(deletedAt)` ada di migrasi; pengukuran NFR-1 dilakukan dengan data uji 5.000 judul.
- [ ] Endpoint terdokumentasi di Swagger.

## 20. Dependensi dan Asumsi

**Dependensi:** tabel `Book` dan `BookCopy` dari F-10; F-08 untuk aksi reservasi; F-02 untuk mengenali pengguna login pada detail.

**Asumsi**
- Koleksi di kisaran ribuan judul; pencarian `ILIKE` tanpa indeks teks khusus cukup.
- Kategori berupa teks bebas yang dijaga konsistensinya lewat F-10.
- Satu bahasa antarmuka (Indonesia).

## 21. Risiko dan Rilis

| Risiko | Penanganan |
|---|---|
| Pencarian melambat saat koleksi bertambah | Ukur pada NFR-1; bila perlu tambah indeks trigram PostgreSQL (`pg_trgm`) |
| Kategori tidak konsisten ("Teknologi Informasi" vs "TI") | Diatasi di F-10 dengan saran kategori yang sudah ada |
| Data ketersediaan sedikit basi di layar yang lama terbuka | Aksi akhir tetap divalidasi server; layar dimuat ulang saat aksi gagal |

**Rilis:** satu tahap bersama F-10 (data buku harus ada).

## 22. Keputusan dan Pertanyaan Terbuka

| ID | Soal | Keputusan |
|---|---|---|
| K-1 | Katalog publik atau wajib login | Publik; reservasi perlu login |
| K-2 | Pencarian | `ILIKE` pada judul, penulis, ISBN; tanpa fuzzy |
| K-3 | Antrean ditampilkan | Hanya jumlah, tanpa identitas |
| K-4 | Sampul dan sinopsis | Ditunda |
| K-5 | Ukuran halaman | 12 per halaman, maksimal 100 |

Tidak ada pertanyaan terbuka.