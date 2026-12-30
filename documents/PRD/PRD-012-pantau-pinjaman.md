# PRD-012 — Pantau Pinjaman

## 1. Informasi Dokumen

| Item | Isi |
|---|---|
| ID | PRD-012 |
| Versi | 0.1 |
| Status | Draf, menunggu pemeriksaan |
| Tanggal | 2026-12-14 |
| Penanggung jawab | [isi nama penanggung jawab] |
| Fitur | F-12 Pantau pinjaman |
| Proses terkait | Pendukung P-04, P-05, P-12 (tidak punya diagram BPMN sendiri) |
| Modul | Sirkulasi (`loans`, sisi petugas) |
| Aplikasi | `perpustakaan-api`, `perpustakaan-web` |
| Fitur terkait | F-05 Pengembalian, F-07 Pinjaman saya, F-13 Kelola denda, F-14 Buku hilang, F-15 Dashboard |

## 2. Ringkasan

Petugas dan admin melihat **semua pinjaman** di perpustakaan dalam satu daftar yang dapat dicari dan disaring: siapa meminjam buku apa, kapan jatuh tempo, mana yang terlambat, dan berapa estimasi dendanya. Dari daftar ini petugas membuka detail pinjaman (beserta riwayat kejadiannya) dan menuju aksi lain, misalnya menandai buku hilang (F-14). Fitur ini hanya membaca data dan tidak mengubah apa pun.

## 3. Latar Belakang dan Masalah

- Petugas perlu tahu buku mana yang sedang berada di tangan siapa dan siapa yang terlambat, untuk menagih dan menjawab pertanyaan anggota.
- Pencatatan manual tidak memungkinkan pencarian cepat berdasarkan NIM, nama, atau judul.
- Tanpa daftar terlambat, petugas tidak punya dasar untuk menindaklanjuti keterlambatan.
- Ketika anggota mengaku sudah mengembalikan buku, petugas butuh bukti catatan pinjaman beserta petugas yang mengonfirmasi.

## 4. Tujuan

| ID | Tujuan | Ukuran berhasil |
|---|---|---|
| G-1 | Menemukan pinjaman dengan cepat | Pencarian NIM, nama, judul, atau kode eksemplar mengembalikan hasil ≤ 800 ms p95 pada 10.000 pinjaman |
| G-2 | Keterlambatan terlihat jelas | Satu klik menyaring pinjaman terlambat, lengkap dengan hari terlambat dan estimasi denda |
| G-3 | Data akurat | Status, jatuh tempo, dan hitungan terlambat sama dengan data database |
| G-4 | Jejak lengkap | Detail pinjaman menunjukkan waktu pinjam, perpanjangan, kembali atau hilang, petugas yang mengonfirmasi, dan denda terkait |
| G-5 | Hanya petugas | 0 akses anggota ke daftar semua pinjaman |

## 5. Scope

**Dikerjakan**
- Daftar semua pinjaman dengan pencarian, filter status, filter terlambat, rentang tanggal, urutan, dan paginasi.
- Ringkasan jumlah per status di atas daftar.
- Detail pinjaman dengan linimasa kejadian.
- Pintasan menuju aksi terkait (tandai hilang, lihat denda).

**Ditunda**
- Ekspor CSV atau PDF.
- Pengingat massal kepada anggota yang terlambat.
- Penyimpanan filter favorit.

**Tidak dikerjakan**
- Mengubah pinjaman dari daftar ini (selain pintasan ke aksi di fitur lain).
- Laporan statistik (F-15).

## 6. Pengguna dan Hak Akses

Pengguna: petugas (`STAFF`) dan admin (`ADMIN`). Anggota hanya melihat pinjamannya sendiri lewat F-07.

## 7. User Story

- **US-1** Sebagai petugas, saya ingin melihat semua pinjaman dan menyaringnya berdasarkan status, supaya tahu kondisi sirkulasi.
- **US-2** Sebagai petugas, saya ingin melihat daftar pinjaman terlambat beserta estimasi dendanya, supaya bisa menindaklanjuti.
- **US-3** Sebagai petugas, saya ingin mencari berdasarkan NIM, nama, judul, atau kode eksemplar, supaya cepat menjawab pertanyaan anggota.
- **US-4** Sebagai petugas, saya ingin membuka detail satu pinjaman beserta riwayat kejadiannya, supaya bisa menyelesaikan sengketa.
- **US-5** Sebagai petugas, saya ingin langsung menandai buku hilang dari pinjaman yang bersangkutan, supaya tidak berpindah-pindah menu.
- **US-6** Sebagai admin, saya ingin melihat siapa petugas yang mengonfirmasi pengembalian, supaya ada akuntabilitas.

## 8. Kebutuhan Fungsional

| ID | Kebutuhan | Story |
|---|---|---|
| FR-1 | `GET /loans` mengembalikan daftar pinjaman berpaginasi (awal 20, maksimal 100) dengan data anggota (nama, NIM), buku, kode eksemplar, tanggal pinjam, jatuh tempo, status, dan penanda terlambat | US-1 |
| FR-2 | Filter `status`: `active`, `returned`, `lost`, atau tidak diisi (semua) | US-1 |
| FR-3 | Filter `overdue=true` menampilkan pinjaman `ACTIVE` dengan jatuh tempo sebelum sekarang, diurut dari yang paling lama terlambat | US-2 |
| FR-4 | Setiap item pinjaman terlambat memuat `daysLate` dan `estimatedFine` (hari terlambat x tarif per hari), dengan keterangan bahwa itu estimasi | US-2 |
| FR-5 | Pencarian `q` mencocokkan NIM (awalan), nama anggota, judul, penulis, dan kode eksemplar, tanpa peka huruf besar-kecil | US-3 |
| FR-6 | Filter `status`, `overdue`, dan `q` (nama, awalan NIM, kode eksemplar, judul) | US-1 |
| FR-7 | Pengurutan: jatuh tempo terdekat (awal untuk `active`), terbaru dipinjam, terlambat terlama | US-1 |
| FR-8 | `GET /loans/summary` mengembalikan jumlah per kelompok: aktif, terlambat, jatuh tempo hari ini, dikembalikan 7 hari terakhir, hilang | US-1 |
| FR-9 | `GET /loans/:id` mengembalikan detail pinjaman: anggota, buku, eksemplar, `borrowedAt`, `dueDate`, `renewCount`, `returnedAt` dan petugas pengonfirmasi, `lostAt` dan petugas penanda, denda terkait (tipe, nominal, status bayar), serta linimasa kejadian | US-4, US-6 |
| FR-10 | Linimasa dibangun dari kolom data yang ada: dipinjam, diperpanjang (jumlah), dikembalikan, ditandai hilang, denda dibuat, denda dilunasi, tanpa tabel audit terpisah | US-4 |
| FR-11 | Pada baris atau detail pinjaman `ACTIVE`, tersedia tombol Tandai Hilang yang membuka dialog F-14; pada pinjaman dengan denda, tersedia tautan ke F-13 | US-5 |
| FR-12 | Halaman `/admin/loans`: kartu ringkasan yang dapat diklik sebagai filter cepat, kolom pencarian, filter, tabel, dan paginasi | US-1 |
| FR-13 | Keadaan kosong, memuat, dan gagal ditangani; filter tercermin pada URL | US-1 |
| FR-14 | Hanya `STAFF` dan `ADMIN` yang dapat memanggil semua endpoint ini | US-6 |

## 9. Aturan Bisnis

| ID | Aturan |
|---|---|
| BR-1 | Pinjaman terlambat = status `ACTIVE` dan `dueDate` sebelum sekarang; tidak disimpan sebagai status (BR-1 PRD-007) |
| BR-2 | Hari terlambat dihitung dengan hari kalender zona waktu kampus (BR-2 PRD-005); estimasi denda memakai tarif berlaku saat ini dan hanya perkiraan |
| BR-3 | Pinjaman `RETURNED` dan `LOST` menampilkan denda yang sudah tercatat (bukan estimasi) |
| BR-4 | "Jatuh tempo hari ini" = pinjaman `ACTIVE` dengan tanggal jatuh tempo (zona kampus) sama dengan hari ini |
| BR-5 | Daftar hanya membaca; tidak ada perubahan data melalui endpoint ini |
| BR-6 | Data anggota yang ditampilkan dibatasi pada nama dan NIM |

**Contoh ringkasan**

| Kelompok | Definisi |
|---|---|
| Aktif | status `ACTIVE` |
| Terlambat | `ACTIVE` dan jatuh tempo sebelum sekarang |
| Jatuh tempo hari ini | `ACTIVE` dan tanggal jatuh tempo = hari ini |
| Dikembalikan 7 hari terakhir | `RETURNED` dengan `returnedAt` dalam 7 hari terakhir |
| Hilang | status `LOST` |

## 10. Alur

```mermaid
flowchart TD
  A["Petugas membuka /admin/loans"] --> B["GET /loans/summary dan GET /loans"]
  B --> C["Lihat kartu ringkasan dan tabel"]
  C --> D{"Tindakan"}
  D -- "klik kartu atau ubah filter" --> E["Daftar tersaring"]
  D -- "ketik pencarian" --> E
  D -- "buka detail" --> F["GET /loans/:id: data dan linimasa"]
  F --> G{"Aksi lanjutan"}
  G -- "Tandai Hilang" --> H["Dialog F-14"]
  G -- "Lihat denda" --> I["/admin/fines (F-13)"]
```

## 11. Data dan API

Tabel yang dibaca: `Loan`, `User`, `Book`, `BookCopy`, `Fine` (lihat PRD-004 dan PRD-005). Indeks yang dipakai: `Loan(userId, status)`, `Loan(copyId, status)`, `Loan(dueDate)`, dan indeks pencarian pada `User(nim)`.

| Method | Path | Isi | Akses |
|---|---|---|---|
| GET | `/loans` | Daftar semua pinjaman | `STAFF`, `ADMIN` |
| GET | `/loans/summary` | Ringkasan jumlah | `STAFF`, `ADMIN` |
| GET | `/loans/:id` | Detail dan linimasa | `STAFF`, `ADMIN` |

**`GET /loans`** — parameter: `status` (`active` | `returned` | `lost`), `overdue` (`true`), `q` (nama, awalan NIM, kode eksemplar, atau judul), `sort` (`due_asc` | `borrowed_desc`), `page`, `limit` (awal 20, maks 100). Item:
```json
{
  "id": "c9d0...", "status": "ACTIVE",
  "user": { "name": "Rina Aulia", "nim": "2412005" },
  "copy": { "code": "BK-000123", "book": { "title": "Basis Data Lanjut", "price": 85000 } },
  "borrowedAt": "2026-12-14T02:15:00.000Z", "dueDate": "2026-12-21T15:59:59.000Z",
  "returnedAt": null, "lostAt": null, "renewCount": 0,
  "fine": null, "daysLate": 3, "estimatedFine": 3000
}
```
`daysLate` dan `estimatedFine` dihitung untuk pinjaman `ACTIVE`; untuk `RETURNED`/`LOST` keduanya `0`. `fine` berisi `{ "type", "amount", "paid" }` bila ada.

**`GET /loans/summary`**
```json
{ "active": 42, "overdue": 6, "dueToday": 3, "returnedLast7Days": 58, "lost": 2 }
```

**`GET /loans/:id`**
```json
{
  "id": "c9d0...", "status": "RETURNED", "borrowedAt": "...", "dueDate": "...",
  "returnedAt": "...", "lostAt": null, "renewCount": 1,
  "user": { "id": "u1...", "name": "Rina Aulia", "nim": "2412005" },
  "copy": { "code": "BK-000123",
            "book": { "id": "7a1f...", "title": "Basis Data Lanjut", "author": "A. Pratama", "price": 85000 } },
  "returnedBy": { "name": "Pak Budi" }, "lostBy": null,
  "fine": { "id": "f3a1...", "type": "LATE", "amount": 4000, "paid": false,
            "paidAt": null, "note": null, "paidBy": null }
}
```
Linimasa disusun halaman detail dari kolom-kolom ini (`borrowedAt`, `renewCount`, `returnedAt`, `lostAt`, `fine`); tidak ada bidang `timeline` di respons. Galat: `404 NOT_FOUND`, `403`.

Pencarian memakai `contains` terparameter (SQLite); pencarian NIM memakai awalan (`startsWith`) agar memanfaatkan indeks.

## 12. Tampilan

**`/admin/loans`**
- Baris kartu ringkasan (Aktif, Terlambat, Jatuh tempo hari ini, Dikembalikan 7 hari, Hilang); mengklik kartu menerapkan filter yang sesuai.
- Kolom pencarian ("Cari NIM, nama, judul, atau kode") dan filter status, rentang tanggal, dan urutan.
- Tabel: anggota (nama dan NIM), judul, kode, tanggal pinjam, jatuh tempo, status; pinjaman terlambat berbaris merah dengan "Terlambat N hari, estimasi Rp X"; tombol Detail.
- Paginasi; keadaan memuat, kosong ("Tidak ada pinjaman yang cocok"), gagal.

**Detail pinjaman (panel samping atau halaman)**
- Data anggota, buku, eksemplar; tanggal-tanggal; linimasa kejadian; denda dan statusnya.
- Tombol **Tandai Hilang** (untuk `ACTIVE`) dan tautan **Lihat denda**.

Dapat dipakai di laptop dan HP petugas; tabel berubah menjadi kartu di layar sempit.

## 13. Kasus Tidak Normal

| Kasus | Perilaku |
|---|---|
| Parameter `status`, `sort`, atau tanggal tidak valid | 400 |
| `limit` di luar 1 sampai 100 | 400 |
| `page` melebihi halaman terakhir | Daftar kosong dengan `meta` benar |
| Pencarian dengan karakter khusus | Diperlakukan sebagai teks biasa |
| Anggota yang sudah `INACTIVE` | Tetap tampil dengan nama dan NIM |
| Judul tersembunyi (soft delete) | Pinjaman lama tetap menampilkan judul |
| Pinjaman tanpa denda | `fine` bernilai `null` |
| ID tidak ada | 404 |
| Data berubah saat halaman terbuka | Data baru muncul setelah dimuat ulang atau filter diubah |
| Anggota atau pengguna tanpa login | 403 atau 401 |
| Pinjaman lama dengan `returnedById` kosong (data sebelum fitur) | Petugas ditampilkan "Tidak tercatat" |

## 14. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan | Target |
|---|---|---|---|
| NFR-1 | Performa | `GET /loans` pada 10.000 pinjaman | ≤ 800 ms p95 |
| NFR-2 | Performa | `GET /loans/summary` | ≤ 400 ms p95 |
| NFR-3 | Performa | `GET /loans/:id` | ≤ 300 ms p95 |
| NFR-4 | Keamanan | Hanya `STAFF` dan `ADMIN` | Anggota mendapat 403 |
| NFR-5 | Integritas | Endpoint hanya membaca | 0 baris ditulis |
| NFR-6 | Efisiensi kueri | Tidak ada kueri per baris (N+1) | Satu kueri berjoin per halaman |
| NFR-7 | Aksesibilitas | Tabel dan filter dapat dipakai dengan keyboard; warna disertai teks | Lolos pemeriksaan manual |
| NFR-8 | Pembatasan | 120 permintaan per menit per petugas | Kelebihan 429 |

## 15. Keamanan dan Privasi

| Ancaman | Penanganan |
|---|---|
| Anggota membuka daftar semua pinjaman | Penjaga peran (NFR-4) |
| Kebocoran data pribadi berlebih | Hanya nama dan NIM anggota yang ditampilkan (BR-6); tidak ada email atau data kontak lain |
| Injeksi lewat pencarian | Kueri terparameter |
| Pengambilan data massal oleh akun petugas yang disalahgunakan | Batas paginasi dan pembatasan laju; ekspor massal ditunda |

**Privasi:** daftar ini memuat riwayat baca setiap anggota; akses dibatasi pada petugas dan admin yang menjalankan tugasnya, dan tidak ditulis ke log.

## 16. Pemantauan dan Logging

Log permintaan biasa tanpa isi respons. Diperhatikan: waktu respons daftar (NFR-1) dan pola pencarian yang lambat. Tidak ada alert baru.

## 17. Strategi Pengujian dan Test Case

| Tingkat | Cakupan |
|---|---|
| Unit backend | Perhitungan terlambat dan estimasi denda, penyusun filter dan pengurutan, pembentuk linimasa |
| Integrasi API | Filter, pencarian, paginasi, ringkasan, detail, peran |
| Performa | Data uji 10.000 pinjaman |
| Unit frontend | Kartu ringkasan sebagai filter, URL, tabel |

| ID | Skenario | Hasil yang diharapkan | AC |
|---|---|---|---|
| TC-1 | Buka daftar tanpa filter | Semua pinjaman dengan paginasi | AC-1 |
| TC-2 | Filter `active`, `returned`, `lost` | Hanya status yang dipilih | AC-2 |
| TC-3 | `overdue=true` | Hanya `ACTIVE` terlambat, urut paling lama | AC-3 |
| TC-4 | Pinjaman terlambat 3 hari | `daysLate` 3 dan `estimatedFine` 3.000 | AC-4 |
| TC-5 | Cari NIM, nama, judul, kode (huruf kecil) | Pinjaman yang cocok | AC-5 |
| TC-6 | Filter `status`, `overdue`, dan `q` | Sesuai | AC-6 |
| TC-7 | Dua urutan (`due_asc`, `borrowed_desc`) | Urutan sesuai | AC-6 |
| TC-8 | `GET /loans/summary` | Angka sesuai definisi bagian 9 | AC-7 |
| TC-9 | Klik kartu "Terlambat" | Filter terpasang dan tercermin di URL | AC-8 |
| TC-10 | Detail pinjaman `RETURNED` dengan denda | Linimasa lengkap dan petugas pengonfirmasi | AC-9 |
| TC-11 | Detail pinjaman `LOST` | `lostAt` dan petugas penanda tampil | AC-9 |
| TC-12 | Tombol Tandai Hilang pada `ACTIVE` | Dialog F-14 terbuka; tombol tidak ada pada status lain | AC-10 |
| TC-13 | Anggota memanggil endpoint | 403 | AC-11 |
| TC-14 | Parameter tidak valid | 400 | AC-12 |
| TC-15 | Karakter khusus pada pencarian | Tidak error | AC-12 |
| TC-16 | 10.000 pinjaman, ukur waktu | Memenuhi NFR-1 sampai NFR-3 | AC-13 |
| TC-17 | Hitung jumlah kueri per permintaan daftar | Tidak bertambah seiring jumlah baris | AC-14 |
| TC-18 | Periksa respons | Hanya nama dan NIM anggota, tanpa email | AC-15 |

## 18. Acceptance Criteria

| ID | Kriteria | Kebutuhan |
|---|---|---|
| AC-1 | Daftar semua pinjaman tampil berpaginasi | FR-1 |
| AC-2 | Filter status bekerja | FR-2 |
| AC-3 | Filter terlambat menampilkan pinjaman `ACTIVE` lewat jatuh tempo | FR-3, BR-1, G-2 |
| AC-4 | Hari terlambat dan estimasi denda benar | FR-4, BR-2 |
| AC-5 | Pencarian pada NIM, nama, judul, penulis, dan kode bekerja | FR-5, G-1 |
| AC-6 | Filter dan pengurutan bekerja | FR-6, FR-7 |
| AC-7 | Ringkasan sesuai definisi | FR-8, BR-4, G-3 |
| AC-8 | Kartu ringkasan berfungsi sebagai filter dan tercermin di URL | FR-12, FR-13 |
| AC-9 | Detail memuat linimasa, petugas, dan denda | FR-9, FR-10, G-4 |
| AC-10 | Pintasan Tandai Hilang dan lihat denda tersedia dengan benar | FR-11 |
| AC-11 | Hanya `STAFF` dan `ADMIN` yang dapat mengakses | FR-14, G-5 |
| AC-12 | Parameter tidak valid ditolak dan karakter khusus aman | Bagian 13 |
| AC-13 | Waktu respons memenuhi target | NFR-1 sampai NFR-3 |
| AC-14 | Tidak ada kueri N+1 | NFR-6 |
| AC-15 | Hanya data anggota yang diperlukan yang ditampilkan | BR-6 |

## 19. Definition of Done

- [ ] Semua FR dan NFR terpenuhi, semua AC lolos.
- [ ] Test unit, integrasi, performa, dan frontend lolos.
- [ ] Uji manual TC-1 sampai TC-18 dicatat hasilnya.
- [ ] Data uji 10.000 pinjaman tersedia dan hasil ukur dicatat.
- [ ] Endpoint terdokumentasi di Swagger.

## 20. Dependensi dan Asumsi

**Dependensi:** F-04, F-05, F-14 (menghasilkan data pinjaman), F-13 (tautan denda), F-02 (peran).

**Asumsi**
- Jumlah pinjaman di kisaran puluhan ribu; pencarian `ILIKE` dengan indeks yang ada cukup.
- Petugas bekerja dari laptop atau HP dengan koneksi biasa.

## 21. Risiko dan Rilis

| Risiko | Penanganan |
|---|---|
| Pencarian lambat saat data membesar | Ukur pada NFR-1; bila perlu tambah indeks trigram |
| Estimasi denda disangka nominal final | Keterangan "estimasi" pada tampilan |
| Linimasa tidak lengkap karena tidak ada tabel audit | Dibangun dari kolom yang ada; audit log penuh ditunda |

**Rilis:** satu tahap setelah F-04, F-05, dan F-14.

## 22. Keputusan dan Pertanyaan Terbuka

| ID | Soal | Keputusan |
|---|---|---|
| K-1 | Status terlambat | Dihitung saat dibaca, tidak disimpan |
| K-2 | Linimasa | Dibentuk dari kolom yang ada, tanpa tabel audit |
| K-3 | Data anggota yang tampil | Nama dan NIM saja |
| K-4 | Ekspor | Ditunda |
| K-5 | Ringkasan sebagai filter cepat | Ya |

Tidak ada pertanyaan terbuka.