# PRD-011 — QR Eksemplar

## 1. Informasi Dokumen

| Item | Isi |
|---|---|
| ID | PRD-011 |
| Versi | 0.1 |
| Status | Draf, menunggu pemeriksaan |
| Tanggal | 2026-12-14 |
| Penanggung jawab | [isi nama penanggung jawab] |
| Fitur | F-11 QR eksemplar |
| Proses terkait | P-03 Pengelolaan Koleksi dan Pembuatan QR (langkah cetak stiker; BPMN P-03) |
| Modul | Koleksi (`admin/copies`) |
| Aplikasi | `perpustakaan-api`, `perpustakaan-web` |
| Fitur terkait | F-10 Manajemen koleksi, F-04 Peminjaman, F-05 Pengembalian |

## 2. Ringkasan

Setiap eksemplar fisik memiliki satu kode unik (`BK-000123`). Fitur ini menghasilkan **gambar QR** dari kode itu dan menyediakan halaman cetak berisi lembar stiker yang siap dicetak di kertas A4. Petugas dapat memilih eksemplar tertentu, semua eksemplar satu judul, atau hanya eksemplar yang **belum pernah dicetak**. QR berisi kode eksemplar saja, tanpa data lain, dan menjadi satu-satunya penghubung antara buku fisik dan data di sistem.

## 3. Latar Belakang dan Masalah

- Peminjaman dan pengembalian lewat pindai hanya mungkin bila setiap buku bersticker QR yang terbaca andal.
- Menambah puluhan eksemplar sekaligus membuat petugas butuh cara mencetak stiker dalam jumlah banyak dan tidak ingin mencetak ulang yang sudah ada.
- Stiker yang rusak atau pudar harus bisa dicetak ulang dengan kode yang sama, bukan membuat eksemplar baru.
- QR yang terlalu kecil atau berkualitas rendah gagal terbaca kamera HP.

## 4. Tujuan

| ID | Tujuan | Ukuran berhasil |
|---|---|---|
| G-1 | QR terbaca andal | ≥ 95% pemindaian berhasil pada tiga perangkat uji, jarak 10 sampai 30 cm, cahaya ruangan biasa |
| G-2 | Cetak massal praktis | Petugas mencetak 40 stiker dalam ≤ 3 aksi dari halaman detail judul |
| G-3 | Tidak mencetak berulang tanpa perlu | Filter "belum dicetak" hanya menampilkan eksemplar yang belum pernah dicetak |
| G-4 | Kode tetap | Cetak ulang selalu menghasilkan QR dengan kode yang sama |
| G-5 | QR tidak membocorkan data | Isi QR hanya kode eksemplar |
| G-6 | Hanya petugas yang bisa | 0 pembuatan QR oleh anggota |

## 5. Scope

**Dikerjakan**
- Pembuatan gambar QR (SVG dan PNG) per eksemplar.
- Halaman cetak `/admin/qr-print` dengan pemilihan eksemplar, pratinjau lembar A4, dan tombol Cetak.
- Penandaan eksemplar yang sudah dicetak (`qrPrintedAt`) dan filter "belum dicetak".
- Cetak ulang eksemplar mana pun.

**Ditunda**
- Ukuran dan format stiker yang dapat diatur (selain satu format bawaan).
- Pembuatan berkas PDF di server.
- Kode batang (barcode) selain QR.

**Tidak dikerjakan**
- Pemindaian QR (F-04 dan F-05).
- Pencetakan langsung ke printer label khusus.

## 6. Pengguna dan Hak Akses

Pengguna: petugas (`STAFF`) dan admin (`ADMIN`). Anggota tidak memiliki akses ke endpoint dan halaman ini.

## 7. User Story

- **US-1** Sebagai petugas, saya ingin mencetak stiker QR untuk eksemplar baru, supaya bisa menempelkannya ke buku.
- **US-2** Sebagai petugas, saya ingin hanya mencetak eksemplar yang belum pernah dicetak, supaya tidak boros kertas dan stiker.
- **US-3** Sebagai petugas, saya ingin mencetak ulang QR yang rusak dengan kode yang sama, supaya data buku tidak berubah.
- **US-4** Sebagai petugas, saya ingin melihat pratinjau lembar sebelum mencetak, supaya tidak salah cetak.
- **US-5** Sebagai petugas, saya ingin stiker memuat kode dan judul singkat, supaya buku mudah dikenali manusia jika QR rusak.
- **US-6** Sebagai anggota, saya ingin QR mudah dipindai dari HP, supaya peminjaman lancar.
- **US-7** Sebagai pengelola, saya ingin QR tidak memuat data apa pun selain kode, supaya aman.

## 8. Kebutuhan Fungsional

| ID | Kebutuhan | Story |
|---|---|---|
| FR-1 | `GET /qr/:code` mengembalikan gambar QR SVG untuk satu eksemplar | US-1 |
| FR-2 | `GET /admin/copies?mode=manual&codes=...` mengembalikan daftar eksemplar (kode, status, judul, penulis) untuk disusun menjadi label di halaman cetak | US-1, US-5 |
| FR-3 | Isi QR persis kode eksemplar (misalnya `BK-000123`), tanpa awalan, tautan, atau data lain | US-7 |
| FR-4 | QR dibuat dengan tingkat koreksi galat M, margin tenang minimal 4 modul, dan modul hitam di atas latar putih | US-6 |
| FR-5 | Halaman `/admin/qr-print` memungkinkan memilih eksemplar lewat: satu eksemplar (dari tabel eksemplar), semua eksemplar satu judul, atau semua eksemplar yang `qrPrintedAt` kosong | US-2 |
| FR-6 | Pratinjau menampilkan lembar A4 berisi stiker tersusun dalam kisi 4 kolom x 9 baris (ukuran sel sekitar 47 x 30 mm, margin halaman 10 mm); tiap stiker berisi QR (sisi sekitar 22 mm), kode, judul (dipotong 2 baris), dan nama perpustakaan | US-4, US-5 |
| FR-7 | Tombol **Cetak** memanggil dialog cetak browser dengan gaya cetak khusus (hanya lembar yang tercetak, tanpa menu dan tombol); pengguna dapat memilih "Simpan sebagai PDF" di dialog browser | US-1 |
| FR-8 | Lebih dari 36 stiker otomatis dibagi menjadi beberapa halaman A4 dengan pemisah halaman yang benar | US-1 |
| FR-9 | Setelah petugas menekan **Tandai sudah dicetak**, `POST /admin/copies/mark-printed` mengisi `qrPrintedAt` untuk eksemplar yang dipilih; tanda ini tidak otomatis karena sistem tidak tahu apakah cetakan berhasil | US-2 |
| FR-10 | Eksemplar yang sudah punya `qrPrintedAt` tetap dapat dipilih dan dicetak ulang kapan saja; cetak ulang tidak mengubah kode | US-3 |
| FR-11 | Halaman cetak menampilkan jumlah eksemplar terpilih, jumlah halaman, dan peringatan bila ada eksemplar berstatus `LOST` | US-4 |
| FR-12 | Dari dialog "Tambah Eksemplar" (F-10) tersedia tautan "Cetak QR eksemplar baru" yang membuka halaman cetak dengan eksemplar baru terpilih | US-1 |
| FR-13 | Seluruh endpoint hanya untuk `STAFF` dan `ADMIN` | US-7 |

## 9. Aturan Bisnis

| ID | Aturan |
|---|---|
| BR-1 | Isi QR = kode eksemplar; tidak ada data tambahan (BR-9 PRD-004) |
| BR-2 | Kode eksemplar tidak pernah berubah; cetak ulang memakai kode yang sama |
| BR-3 | Satu eksemplar boleh dicetak berkali-kali |
| BR-4 | `qrPrintedAt` menyimpan waktu terakhir petugas menandai sudah dicetak |
| BR-5 | Sekali pembuatan batch maksimal 100 kode |
| BR-6 | Ukuran minimal QR tercetak 20 mm agar terbaca kamera HP; format bawaan 22 mm |
| BR-7 | Stiker memuat: QR, kode, judul (maksimal 2 baris), nama perpustakaan |
| BR-8 | Judul pada label diambil saat pembuatan; perubahan judul sesudahnya tidak mengubah stiker yang sudah dicetak (kode tetap menjadi acuan) |

## 10. Alur

```mermaid
flowchart TD
  A["Petugas menambah eksemplar (F-10)"] --> B["Buka /admin/qr-print"]
  B --> C{"Pilih cara memilih"}
  C -- "satu eksemplar" --> D["Eksemplar dipilih"]
  C -- "satu judul" --> D
  C -- "belum dicetak" --> D
  D --> E["GET /admin/copies?mode=manual&codes=..."]
  E --> F["Pratinjau lembar A4"]
  F --> G["Tekan Cetak (dialog cetak browser)"]
  G --> H["Tempel stiker pada buku"]
  H --> I["Tekan Tandai sudah dicetak"]
  I --> J["qrPrintedAt terisi"]
```

Proses lengkap per aktor ada di BPMN P-03.

**Contoh lembar:** 10 eksemplar baru dipilih → pratinjau 1 halaman berisi 10 stiker pada kisi 4 x 9 (36 sel, 26 kosong). 40 eksemplar → 2 halaman (36 + 4).

## 11. Data dan API

Satu kolom pada `BookCopy`: `qrPrintedAt DateTime?` (sudah ada pada skema PRD-004). Tidak ada tabel baru.

| Method | Path | Isi | Akses |
|---|---|---|---|
| GET | `/qr/:code` | Gambar QR satu eksemplar (SVG) | Publik |
| GET | `/admin/copies` | Daftar eksemplar (mode `unprinted` / `title` / `manual`) | `STAFF`, `ADMIN` |
| GET | `/admin/copies/unprinted` | Daftar eksemplar yang belum dicetak | `STAFF`, `ADMIN` |
| POST | `/admin/copies/mark-printed` | Menandai eksemplar sudah dicetak | `STAFF`, `ADMIN` |

**`GET /qr/:code`** — tanpa parameter. Respons `200` `Content-Type: image/svg+xml` dengan `Cache-Control: public, max-age=31536000, immutable`. Lebar tetap 240 px. Kode yang tidak berpola `BK-NNNNNN` ditolak `400 VALIDATION_FAILED`. Gambar tidak memuat data pribadi, jadi boleh publik dan di-cache lama.

**`GET /admin/copies`** — parameter `mode` (`unprinted` | `title` | `manual`), `bookId`, `codes` (daftar kode untuk `manual`); mengembalikan larik hingga 200 baris `{ code, status, book: { title, author } }`.

**`GET /admin/copies/unprinted`** — tanpa parameter; larik hingga 200 baris `{ code, status, book: { title, author } }` untuk `qrPrintedAt: null`.

**`POST /admin/copies/mark-printed`** — permintaan `{ "codes": ["BK-000124", "BK-000125"] }`, respons `200` `{ "printed": 2 }`. Kode yang tidak berpola `BK-NNNNNN` diabaikan; bila tidak ada yang valid → `400 VALIDATION_FAILED`.

**Penghasil QR:** pustaka `qrcode` di server (`toString` SVG) dengan opsi `errorCorrectionLevel: 'M'`, `margin: 4`, `width: 240`. Halaman `/admin/qr-print` menyusun labelnya sendiri di browser.

## 12. Tampilan

**`/admin/qr-print`**
- Bagian pilih: tiga pilihan (Eksemplar yang belum dicetak, Semua eksemplar satu judul dengan pencarian judul, Pilih manual dengan kotak centang dari daftar).
- Ringkasan: "24 eksemplar terpilih, 1 halaman A4". Peringatan untuk eksemplar `LOST`.
- Pratinjau lembar A4 dengan kisi stiker.
- Tombol **Cetak** dan, setelah mencetak, tombol **Tandai sudah dicetak**.
- Panduan singkat: "Cetak dengan skala 100% (jangan 'sesuaikan ke halaman') agar ukuran QR tepat."

**Gaya cetak:** hanya area lembar yang tercetak; menu, tombol, dan ringkasan disembunyikan; ukuran dalam milimeter; jeda halaman setiap 36 stiker.

**Tabel eksemplar di `/admin/books/[id]` (F-10):** tombol QR per baris yang membuka pratinjau satu stiker, dan status "Sudah dicetak / Belum dicetak".

## 13. Kasus Tidak Normal

| Kasus | Perilaku |
|---|---|
| Kode tidak ada | 404 untuk satu eksemplar; masuk `notFound` pada batch |
| Format kode salah | 400 |
| Lebih dari 100 kode | 400 |
| Memilih eksemplar `LOST` | Peringatan di pratinjau; tetap dapat dicetak (mis. untuk arsip) |
| Judul sangat panjang | Dipotong 2 baris dengan elipsis pada label |
| Judul berisi huruf non-Latin | Tercetak sesuai kemampuan font browser |
| Dicetak dengan skala "sesuaikan ke halaman" | QR menyusut; panduan di halaman memperingatkan, dan QR tetap terbaca bila di atas ukuran minimal |
| Petugas lupa menekan "Tandai sudah dicetak" | Eksemplar tetap muncul di daftar "belum dicetak" dan bisa dicetak ulang atau ditandai kemudian |
| Printer kehabisan tinta | Cetak ulang dari halaman yang sama |
| Stiker rusak | Cetak ulang dengan kode yang sama (BR-2) |
| Judul diubah sesudah stiker dicetak | Stiker lama tetap benar karena kode tidak berubah (BR-8) |
| Anggota membuka halaman | 403 |

## 14. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan | Target |
|---|---|---|---|
| NFR-1 | Keterbacaan | Pemindaian QR tercetak | ≥ 95% berhasil pada tiga perangkat uji (jarak 10 sampai 30 cm, cahaya biasa) |
| NFR-2 | Performa | `GET /admin/copies?mode=manual` untuk 100 kode | ≤ 2 detik |
| NFR-3 | Performa | `GET /qr/:code` | ≤ 200 ms p95 |
| NFR-4 | Keamanan | Hanya `STAFF` dan `ADMIN` | Anggota mendapat 403 |
| NFR-5 | Privasi | Isi QR hanya kode | 0 data lain |
| NFR-6 | Kualitas cetak | Ukuran QR tercetak dan margin tenang | ≥ 20 mm dan ≥ 4 modul |
| NFR-7 | Kompatibilitas | Cetak berfungsi di Chrome dan Safari terbaru, dan dapat disimpan sebagai PDF | Lolos uji manual |
| NFR-8 | Aksesibilitas | Halaman dapat dipakai dengan keyboard | Lolos pemeriksaan manual |

## 15. Keamanan dan Privasi

| Ancaman | Penanganan |
|---|---|
| Pembuatan QR massal oleh pihak tidak berwenang | Endpoint hanya untuk `STAFF` dan `ADMIN` (NFR-4) |
| Kebocoran data lewat isi QR | Hanya kode eksemplar (BR-1) |
| Injeksi lewat judul pada label atau SVG | Judul di-escape sebelum disisipkan pada tampilan; SVG QR dihasilkan pustaka dan tidak memuat teks bebas |
| Pemalsuan stiker | Kode palsu tidak berguna kecuali ada di database dan memenuhi syarat peminjaman |
| Penebakan kode berurutan | Tidak memberi akses; hanya mengarah pada pratinjau judul dan penulis yang sudah publik |

**Privasi:** tidak ada data pribadi pada QR maupun label.

## 16. Pemantauan dan Logging

| Kejadian | Isi log |
|---|---|
| Batch QR dibuat | ID petugas, jumlah kode |
| Eksemplar ditandai dicetak | ID petugas, jumlah |

Diperhatikan: tidak ada metrik atau alert baru.

## 17. Strategi Pengujian dan Test Case

| Tingkat | Cakupan |
|---|---|
| Unit backend | Validasi kode, batas batch, penentuan eksemplar belum dicetak |
| Integrasi API | Semua endpoint, peran, `notFound` |
| Unit frontend | Pemilihan eksemplar, pembagian halaman, gaya cetak |
| Manual | Cetak nyata pada kertas, pemindaian dengan HP |

| ID | Skenario | Hasil yang diharapkan | AC |
|---|---|---|---|
| TC-1 | Ambil QR satu eksemplar (SVG dan PNG) | Gambar valid; hasil pindai sama dengan kode | AC-1, AC-2 |
| TC-2 | Periksa isi QR yang dipindai | Hanya `BK-000124`, tanpa data lain | AC-2 |
| TC-3 | Batch 100 dan 101 kode | 200 lalu 400 | AC-3 |
| TC-4 | Batch dengan kode tidak ada | Masuk `notFound`; lainnya normal | AC-3 |
| TC-5 | Pilih "belum dicetak" setelah menambah 10 eksemplar | 10 eksemplar terpilih | AC-4 |
| TC-6 | Tandai sudah dicetak lalu buka "belum dicetak" | Eksemplar tadi tidak muncul | AC-5 |
| TC-7 | Cetak ulang eksemplar yang sudah ditandai | Dapat dipilih; kode sama | AC-6 |
| TC-8 | 40 eksemplar | 2 halaman A4 (36 + 4) | AC-7 |
| TC-9 | Pratinjau dan cetak ke PDF | Hanya lembar yang tercetak; ukuran QR 22 mm | AC-8 |
| TC-10 | Pindai hasil cetak dengan tiga perangkat | ≥ 95% berhasil | AC-9 |
| TC-11 | Judul panjang dan non-Latin | Terpotong rapi, tidak keluar sel | AC-10 |
| TC-12 | Pilih eksemplar `LOST` | Peringatan tampil | AC-11 |
| TC-13 | Anggota memanggil endpoint | 403 | AC-12 |
| TC-14 | Ubah judul lalu cetak ulang | Kode tetap; label memakai judul baru | AC-6 |
| TC-15 | Ukur waktu batch 100 kode | ≤ 2 detik | AC-13 |
| TC-16 | Alur dari dialog Tambah Eksemplar | Eksemplar baru terpilih otomatis | AC-14 |

## 18. Acceptance Criteria

| ID | Kriteria | Kebutuhan |
|---|---|---|
| AC-1 | QR dapat dibuat untuk satu eksemplar dalam format SVG dan PNG | FR-1 |
| AC-2 | Isi QR persis kode eksemplar | FR-3, BR-1, G-5 |
| AC-3 | Batch dibatasi 100 dan mengembalikan `notFound` untuk kode tidak ada | FR-2, BR-5 |
| AC-4 | Filter "belum dicetak" menampilkan hanya eksemplar tanpa `qrPrintedAt` | FR-5, G-3 |
| AC-5 | Menandai sudah dicetak mengisi `qrPrintedAt` | FR-9, BR-4 |
| AC-6 | Cetak ulang selalu memakai kode yang sama | FR-10, BR-2, G-4 |
| AC-7 | Stiker dibagi ke beberapa halaman A4 dengan benar | FR-8 |
| AC-8 | Lembar cetak berukuran sesuai dan hanya memuat area stiker | FR-6, FR-7, BR-6 |
| AC-9 | QR tercetak terbaca andal | NFR-1, G-1 |
| AC-10 | Label menampilkan kode dan judul dengan rapi | FR-6, BR-7 |
| AC-11 | Eksemplar `LOST` diberi peringatan | FR-11 |
| AC-12 | Hanya `STAFF` dan `ADMIN` yang dapat mengakses | FR-13, G-6 |
| AC-13 | Waktu respons memenuhi target | NFR-2, NFR-3 |
| AC-14 | Eksemplar baru dapat langsung dicetak dari dialog tambah eksemplar | FR-12, G-2 |

## 19. Definition of Done

- [ ] Semua FR dan NFR terpenuhi, semua AC lolos.
- [ ] Test unit, integrasi, dan frontend lolos.
- [ ] Uji manual TC-1 sampai TC-16 dicatat hasilnya, termasuk cetak nyata dan pindai dengan tiga perangkat.
- [ ] Gaya cetak diuji di Chrome dan Safari.
- [ ] Endpoint terdokumentasi di Swagger.

## 20. Dependensi dan Asumsi

**Dependensi:** F-10 (eksemplar dan kodenya), F-02 (peran), pustaka `qrcode`, printer dan kertas stiker A4 kisi.

**Asumsi**
- Perpustakaan memakai kertas stiker A4 dengan kisi yang cukup dekat dengan 4 x 9, atau menggunting dan menempel stiker.
- Petugas dapat mengatur skala cetak 100%.
- Satu stiker per buku ditempel di tempat yang konsisten (misalnya sampul belakang).

## 21. Risiko dan Rilis

| Risiko | Penanganan |
|---|---|
| Stiker tidak sesuai ukuran kertas yang tersedia | Ukuran bawaan dibuat umum; format yang dapat diatur ditunda |
| QR gagal terbaca karena kualitas printer atau stiker | Koreksi galat M, margin tenang, ukuran minimal 20 mm, dan input kode manual di F-04 dan F-05 sebagai cadangan |
| Stiker terkelupas atau pudar | Cetak ulang dengan kode sama |
| Tanda "sudah dicetak" tidak akurat | Ditandai manual oleh petugas dan bukan sumber kebenaran; eksemplar tetap dapat dicetak ulang |

**Rilis:** satu tahap, bersama F-10.

## 22. Keputusan dan Pertanyaan Terbuka

| ID | Soal | Keputusan |
|---|---|---|
| K-1 | Cara mencetak | Halaman HTML dengan gaya cetak; PDF lewat dialog browser, bukan dibuat server |
| K-2 | Isi QR | Hanya kode eksemplar |
| K-3 | Tanda sudah dicetak | Manual oleh petugas |
| K-4 | Format stiker | Satu format bawaan 4 x 9 per A4 |
| K-5 | Tingkat koreksi galat | M |
| K-6 | Barcode lain | Tidak dikerjakan |

**Pertanyaan terbuka:** jenis kertas stiker yang akan dipakai perpustakaan (ukuran kisinya) belum diketahui; format bawaan bisa disesuaikan setelah diketahui.