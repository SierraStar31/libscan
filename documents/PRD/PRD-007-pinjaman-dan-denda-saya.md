# PRD-007 — Pinjaman dan Denda Saya

## 1. Informasi Dokumen

| Item | Isi |
|---|---|
| ID | PRD-007 |
| Versi | 0.1 |
| Status | Draf, menunggu pemeriksaan |
| Tanggal | 2026-12-14 |
| Penanggung jawab | [isi nama penanggung jawab] |
| Fitur | F-07 Pinjaman dan denda saya |
| Proses terkait | Pendukung P-04, P-05, P-06, P-08, P-09 (tidak punya diagram BPMN sendiri) |
| Modul | Sirkulasi (`loans`, `fines`) |
| Aplikasi | `perpustakaan-api`, `perpustakaan-web` |
| Fitur terkait | F-04 Peminjaman, F-06 Perpanjangan, F-09 Pengingat kalender, F-13 Kelola denda |

## 2. Ringkasan

Halaman **Pinjaman Saya** adalah pusat informasi pribadi anggota tentang kewajibannya: buku yang sedang dipinjam beserta sisa waktu dan label peringatan (kuning mendekati jatuh tempo, merah terlambat), riwayat pinjaman, dan denda beserta statusnya. Dari halaman ini anggota juga memulai perpanjangan (F-06) dan menambahkan pengingat ke kalender (F-09). Halaman ini hanya membaca data milik pemanggil.

## 3. Latar Belakang dan Masalah

- Anggota sering lupa buku apa yang dipinjam, kapan jatuh tempo, dan berapa denda yang harus dibayar.
- Anggota yang tidak tahu bahwa ia punya denda atau pinjaman terlambat bingung saat peminjaman berikutnya ditolak.
- Tanpa penanda visual, jatuh tempo yang dekat tidak terlihat.
- Riwayat pinjaman berguna sebagai bukti ketika ada selisih dengan catatan petugas.

## 4. Tujuan

| ID | Tujuan | Ukuran berhasil |
|---|---|---|
| G-1 | Anggota tahu kewajibannya | 100% pinjaman aktif tampil dengan jatuh tempo dan sisa hari |
| G-2 | Peringatan terlihat | Pinjaman dengan sisa 0 sampai 2 hari berlabel kuning; yang terlambat berlabel merah |
| G-3 | Denda transparan | Total denda belum lunas dan rincian tiap denda tampil dan sama dengan data database |
| G-4 | Data pribadi terjaga | 0 data milik anggota lain tampil |
| G-5 | Penjelasan atas penolakan peminjaman | Ringkasan menampilkan sisa kuota, denda belum lunas, dan pinjaman terlambat yang menjadi penyebab penolakan |
| G-6 | Cepat dimuat | Halaman selesai tampil ≤ 2 detik pada jaringan seluler biasa |

## 5. Scope

**Dikerjakan**
- Ringkasan: sisa kuota, jumlah pinjaman terlambat, total denda belum lunas.
- Tab Aktif, Riwayat, dan Denda.
- Label peringatan dan estimasi denda untuk pinjaman terlambat yang belum dikembalikan.
- Tombol Perpanjang dan Tambah ke Kalender pada pinjaman aktif.
- Spanduk peringatan di halaman Katalog dan Pinjaman Saya.

**Ditunda**
- Ekspor riwayat (PDF atau CSV).
- Filter dan pencarian riwayat.
- Notifikasi dorong (push) dan email.

**Tidak dikerjakan**
- Pembayaran denda online (dicatat petugas, F-13).
- Melihat data anggota lain (petugas memakai F-12 dan F-13).

## 6. Pengguna dan Hak Akses

Pengguna: semua peran yang login (anggota, petugas, admin) untuk data mereka sendiri. Tidak ada parameter yang memungkinkan melihat data pengguna lain; identitas selalu dari token.

## 7. User Story

- **US-1** Sebagai anggota, saya ingin melihat semua buku yang sedang saya pinjam beserta jatuh tempo, supaya tidak lupa mengembalikan.
- **US-2** Sebagai anggota, saya ingin pinjaman yang hampir jatuh tempo atau terlambat tampak mencolok, supaya saya bertindak tepat waktu.
- **US-3** Sebagai anggota, saya ingin melihat denda saya dan alasannya, supaya saya tahu apa yang perlu dibayar.
- **US-4** Sebagai anggota, saya ingin melihat riwayat pinjaman, supaya bisa mengecek buku yang pernah saya pinjam.
- **US-5** Sebagai anggota yang peminjamannya ditolak, saya ingin melihat sisa kuota dan penyebabnya di satu tempat, supaya tahu langkah selanjutnya.
- **US-6** Sebagai anggota, saya ingin langsung memperpanjang atau menambahkan pengingat dari daftar ini, supaya tidak berpindah-pindah halaman.

## 8. Kebutuhan Fungsional

| ID | Kebutuhan | Story |
|---|---|---|
| FR-1 | Halaman `/my-loans` memiliki tiga tab: Aktif, Riwayat, Denda; tab awal Aktif | US-1 |
| FR-2 | Tab Aktif menampilkan pinjaman `ACTIVE` diurut dari jatuh tempo terdekat: judul, penulis, kode eksemplar, tanggal pinjam, jatuh tempo, sisa hari | US-1 |
| FR-3 | Label peringatan: normal bila sisa lebih dari 2 hari; kuning bila sisa 0 sampai 2 hari (termasuk hari jatuh tempo); merah bila lewat jatuh tempo dengan teks "Terlambat N hari" | US-2 |
| FR-4 | Untuk pinjaman terlambat yang belum dikembalikan, ditampilkan "Estimasi denda saat ini: Rp X (belum dicatat, final saat dikembalikan)" | US-3 |
| FR-5 | Ringkasan di atas tab menampilkan: jumlah pinjaman aktif dari batas, jumlah terlambat, total denda belum lunas | US-5 |
| FR-6 | Bila ada denda belum lunas atau pinjaman terlambat, ringkasan menampilkan penjelasan bahwa peminjaman baru diblokir sampai diselesaikan | US-5 |
| FR-7 | Tiap pinjaman aktif menampilkan tombol Perpanjang (F-06, dengan `canRenew` dan alasan) dan Tambah ke Kalender (F-09) | US-6 |
| FR-8 | Tab Riwayat menampilkan pinjaman `RETURNED` dan `LOST`: judul, tanggal pinjam, tanggal kembali atau hilang, denda terkait; diurut terbaru, dengan paginasi | US-4 |
| FR-9 | Tab Denda menampilkan denda dengan jenis (keterlambatan atau buku hilang), judul, nominal, tanggal dibuat, status (belum lunas atau lunas, dengan tanggal), dan total belum lunas; ada keterangan "Pembayaran dilakukan tunai ke petugas perpustakaan" | US-3 |
| FR-10 | Spanduk peringatan tampil di `/books` dan `/my-loans` bila ada pinjaman berlabel kuning atau merah atau denda belum lunas, dengan ringkasan ("2 buku jatuh tempo dalam 2 hari") dan tautan ke Pinjaman Saya | US-2 |
| FR-11 | Keadaan kosong tiap tab: "Kamu belum meminjam buku" dengan tautan ke katalog, "Belum ada riwayat", "Tidak ada denda" | US-1 |
| FR-12 | Semua data berasal dari akun pemanggil menurut token; tidak ada parameter `userId` | US-3 |

## 9. Aturan Bisnis

| ID | Aturan |
|---|---|
| BR-1 | Pinjaman terlambat = status `ACTIVE` dan `dueDate` sebelum waktu sekarang; tidak disimpan sebagai status |
| BR-2 | Sisa hari dihitung dengan selisih tanggal kalender zona waktu kampus antara tanggal jatuh tempo dan hari ini |
| BR-3 | Label: sisa ≥ 3 hari normal; 0 sampai 2 hari kuning; di bawah 0 merah |
| BR-4 | Estimasi denda = hari terlambat x `FINE_PER_DAY`; hanya perkiraan sampai pinjaman dikembalikan, tidak disimpan |
| BR-5 | Total denda belum lunas = jumlah nominal denda `paid = false` milik anggota |
| BR-6 | Riwayat memuat pinjaman berstatus `RETURNED` dan `LOST` |
| BR-7 | Anggota hanya melihat data miliknya sendiri |
| BR-8 | Peminjaman baru diblokir bila ada denda belum lunas atau pinjaman terlambat (BR-5 PRD-004); halaman ini hanya menjelaskan keadaannya |

**Contoh label** (hari ini Kamis 17 Des)

| Jatuh tempo | Sisa | Label |
|---|---|---|
| Senin 21 Des | 4 hari | Normal |
| Sabtu 19 Des | 2 hari | Kuning |
| Kamis 17 Des | 0 hari | Kuning ("Jatuh tempo hari ini") |
| Selasa 15 Des | -2 hari | Merah ("Terlambat 2 hari", estimasi Rp2.000) |

## 10. Alur

```mermaid
flowchart TD
  A["Anggota membuka /my-loans"] --> B["GET /loans/me/summary"]
  B --> C["Tampilkan ringkasan dan spanduk"]
  C --> D{"Tab dipilih"}
  D -- Aktif --> E["GET /loans/me?status=active"]
  D -- Riwayat --> F["GET /loans/me/history"]
  D -- Denda --> G["GET /loans/me/fines"]
  E --> H["Daftar dengan label dan tombol Perpanjang, Kalender"]
  F --> I["Daftar riwayat berpaginasi"]
  G --> J["Daftar denda dan total belum lunas"]
```

## 11. Data dan API

Tabel: `Loan`, `Fine`, `Book`, `BookCopy` (hanya baca).

| Method | Path | Isi | Akses |
|---|---|---|---|
| GET | `/loans/me/summary` | Ringkasan kuota, terlambat, denda | Semua peran login |
| GET | `/loans/me` | Daftar pinjaman aktif milik sendiri | Semua peran login |
| GET | `/loans/me/history` | Riwayat pinjaman (20 terakhir) | Semua peran login |
| GET | `/loans/me/fines` | Denda milik sendiri | Semua peran login |

**`GET /loans/me/summary`**
```json
{
  "activeCount": 2, "maxActive": 3,
  "overdueCount": 1,
  "unpaidFineTotal": 4000, "unpaidFineCount": 1,
  "blockedFromBorrowing": true
}
```

**`GET /loans/me`** — tanpa parameter; larik pinjaman `ACTIVE` milik pemanggil. Item:
```json
{
  "id": "c9d0...", "code": "BK-000123",
  "bookId": "7a1f...", "title": "Basis Data Lanjut", "author": "A. Pratama",
  "borrowedAt": "2026-12-14T02:15:00.000Z",
  "dueDate": "2026-12-21T15:59:59.000Z",
  "renewCount": 0, "daysLeft": 4, "overdue": false,
  "estimatedFine": 0,
  "canRenew": true, "blockedReason": null, "waiting": 0
}
```
`waiting` = jumlah reservasi `WAITING` untuk judul itu; `blockedReason` salah satu `null`, `LOAN_OVERDUE`, `RENEWAL_LIMIT_REACHED`, `BOOK_HAS_WAITING_RESERVATIONS`.

**`GET /loans/me/history`** → larik 20 pinjaman terakhir berstatus `RETURNED`/`LOST`: `{ id, status, borrowedAt, returnedAt, lostAt, copy: { code, book: { title } }, fine: { type, amount, paid } | null }`.


**`GET /loans/me/fines`** → larik semua denda milik pemanggil (belum lunas lebih dulu, lalu terbaru):
```json
[
  { "id": "f3a1...", "type": "LATE", "amount": 4000, "paid": false, "paidAt": null,
    "createdAt": "2026-12-25T03:10:00.000Z",
    "loan": { "copy": { "book": { "title": "Basis Data Lanjut" } } } }
]
```

Semua kueri difilter `userId` dari token. Kueri ringkasan memakai agregat (`COUNT`, `SUM`) pada indeks `Loan(userId, status)` dan `Fine(paid)`.

## 12. Tampilan

**`/my-loans`**
- Kartu ringkasan: "Pinjaman aktif 2 dari 3", "Terlambat 1", "Denda belum lunas Rp4.000". Bila diblokir, kotak penjelasan: "Kamu belum bisa meminjam. Kembalikan buku yang terlambat dan lunasi denda ke petugas."
- Tab Aktif: kartu pinjaman dengan lencana berwarna (hijau normal, kuning dekat, merah terlambat), sisa hari, tombol Perpanjang dan Tambah ke Kalender.
- Tab Riwayat dan Denda: daftar kartu responsif (satu bentuk di semua lebar layar); paginasi 10 butir per halaman.
- Keadaan memuat (kerangka), kosong, dan gagal (tombol Coba lagi).

**Spanduk** di bagian atas `/books` dan `/my-loans`: satu baris ringkas dengan tautan, dapat ditutup untuk sesi itu.

Responsif dari 360 px; warna tidak menjadi satu-satunya penanda (selalu disertai teks).

## 13. Kasus Tidak Normal

| Kasus | Perilaku |
|---|---|
| Belum punya pinjaman | Keadaan kosong dengan tautan ke katalog |
| Pinjaman berstatus `LOST` | Muncul di Riwayat, bukan Aktif; dendanya muncul di tab Denda |
| Judul sudah dihapus (soft delete) | Judul tetap ditampilkan pada pinjaman yang sudah ada |
| `status` pada `/loans/me` tidak diisi atau tidak dikenal | 400 |
| `page` melebihi halaman terakhir | Daftar kosong dengan `meta` benar |
| Perpanjangan atau pengembalian terjadi saat halaman terbuka | Data lama tampil sampai dimuat ulang; aksi divalidasi ulang server; halaman dimuat ulang setelah aksi |
| Jatuh tempo bertepatan tengah malam | Dihitung dengan tanggal zona kampus (BR-2) |
| Jam perangkat anggota salah | Tidak berpengaruh; semua perhitungan di server |
| Denda lunas dibayar saat halaman terbuka | Status berubah setelah dimuat ulang |
| Gagal memuat salah satu tab | Hanya tab itu yang menampilkan pesan gagal |

## 14. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan | Target |
|---|---|---|---|
| NFR-1 | Performa | `GET /loans/me/summary` | ≤ 300 ms p95 |
| NFR-2 | Performa | `GET /loans/me` dan `GET /loans/me/fines` | ≤ 400 ms p95 |
| NFR-3 | Performa | Halaman selesai tampil | ≤ 2 detik pada jaringan seluler biasa |
| NFR-4 | Keamanan | Semua data difilter oleh identitas dari token | 0 kebocoran data antar anggota |
| NFR-5 | Konsistensi | Label dan estimasi dihitung server pada saat permintaan | Tidak bergantung jam perangkat |
| NFR-6 | Aksesibilitas | Warna disertai teks; dapat dipakai dengan keyboard dan layar 360 px | Lolos pemeriksaan manual |
| NFR-7 | Keandalan | Tiap tab memuat data sendiri dan gagal sendiri | Kegagalan satu tab tidak merusak tab lain |
| NFR-8 | Akurasi uang | Nominal bilangan bulat rupiah dan diformat `Rp1.000` | Tanpa pecahan |

## 15. Keamanan dan Privasi

| Ancaman | Penanganan |
|---|---|
| Melihat pinjaman atau denda anggota lain lewat parameter | Tidak ada parameter `userId`; filter dari token (FR-12) |
| Menebak ID denda atau pinjaman | Daftar hanya mengembalikan milik sendiri; tidak ada endpoint detail per ID di fitur ini |
| Kebocoran lewat cache bersama | Respons bersifat pribadi: `Cache-Control: private, no-store` |

**Privasi:** halaman memuat riwayat pinjaman yang menggambarkan kebiasaan membaca; data ini hanya untuk pemiliknya dan petugas atau admin lewat F-12.

## 16. Pemantauan dan Logging

Log permintaan biasa tanpa isi respons. Diperhatikan: waktu respons ringkasan dan daftar (NFR-1, NFR-2). Tidak ada alert baru.

## 17. Strategi Pengujian dan Test Case

| Tingkat | Cakupan |
|---|---|
| Unit backend | Perhitungan sisa hari dan label (batas 0, 2, 3, -1 hari), estimasi denda, penentuan `blockReasons` |
| Integrasi API | Ringkasan, daftar aktif, riwayat, denda; isolasi antar anggota |
| Unit frontend | Lencana, keadaan kosong, spanduk |
| Manual | Tampilan di HP, kontras warna |

| ID | Skenario | Hasil yang diharapkan | AC |
|---|---|---|---|
| TC-1 | Anggota dengan 2 pinjaman aktif | Tab Aktif menampilkan keduanya diurut jatuh tempo terdekat | AC-1 |
| TC-2 | Sisa hari 4, 2, 0, dan -2 | Label normal, kuning, kuning, merah | AC-2 |
| TC-3 | Pinjaman terlambat 2 hari | "Terlambat 2 hari" dan estimasi Rp2.000 | AC-3 |
| TC-4 | Ringkasan dengan 2 aktif, 1 terlambat, denda Rp4.000 | Angka sesuai; `blockedFromBorrowing` true dengan dua alasan | AC-4, AC-5 |
| TC-5 | Anggota tanpa denda dan tanpa terlambat | Tidak ada pemblokiran | AC-5 |
| TC-6 | Tab Riwayat dengan pinjaman `RETURNED` dan `LOST` | Keduanya muncul; dengan denda terkait | AC-6 |
| TC-7 | Tab Denda | Rincian, status, total belum lunas benar | AC-7 |
| TC-8 | Dua anggota memiliki data; anggota A membuka halaman | Hanya data A | AC-8 |
| TC-9 | Coba kirim `userId` lain sebagai parameter | Diabaikan | AC-8 |
| TC-10 | Pinjaman jatuh tempo sebentar lagi | Spanduk tampil di `/books` dan `/my-loans` | AC-9 |
| TC-11 | Tab kosong | Keadaan kosong dengan tautan | AC-10 |
| TC-12 | `status` tidak diisi atau salah | 400 | AC-11 |
| TC-13 | Tombol Perpanjang dan Kalender pada pinjaman aktif | Tampil dan berfungsi sesuai PRD-006 dan PRD-009 | AC-12 |
| TC-14 | Ubah zona waktu perangkat | Label tidak berubah | AC-13 |
| TC-15 | Ukur waktu respons | Memenuhi NFR-1 sampai NFR-3 | AC-14 |
| TC-16 | Putuskan jaringan hanya pada permintaan tab Denda | Tab Denda gagal, tab lain normal | AC-15 |
| TC-17 | Periksa header respons | `Cache-Control: private, no-store` | AC-8 |

## 18. Acceptance Criteria

| ID | Kriteria | Kebutuhan |
|---|---|---|
| AC-1 | Pinjaman aktif tampil lengkap dan terurut dari jatuh tempo terdekat | FR-2, G-1 |
| AC-2 | Label sesuai ambang sisa hari | FR-3, BR-3, G-2 |
| AC-3 | Pinjaman terlambat menampilkan hari terlambat dan estimasi denda | FR-3, FR-4, BR-4 |
| AC-4 | Ringkasan menampilkan kuota, terlambat, dan total denda yang benar | FR-5, BR-5 |
| AC-5 | Pemblokiran peminjaman dijelaskan dengan penyebabnya | FR-6, BR-8, G-5 |
| AC-6 | Riwayat memuat pinjaman selesai dan hilang | FR-8, BR-6 |
| AC-7 | Daftar denda dan total sesuai database | FR-9, G-3 |
| AC-8 | Anggota hanya melihat datanya sendiri | FR-12, BR-7, NFR-4, G-4 |
| AC-9 | Spanduk peringatan tampil sesuai keadaan | FR-10 |
| AC-10 | Keadaan kosong tampil | FR-11 |
| AC-11 | Parameter tidak valid ditolak | Bagian 11 |
| AC-12 | Tombol Perpanjang dan Kalender tersedia pada pinjaman aktif | FR-7 |
| AC-13 | Perhitungan tidak bergantung jam perangkat | NFR-5 |
| AC-14 | Waktu respons dan tampil memenuhi target | NFR-1 sampai NFR-3, G-6 |
| AC-15 | Kegagalan satu tab tidak merusak yang lain | NFR-7 |

## 19. Definition of Done

- [ ] Semua FR dan NFR terpenuhi, semua AC lolos.
- [ ] Test unit, integrasi, dan frontend lolos.
- [ ] Uji manual TC-1 sampai TC-17 dicatat hasilnya.
- [ ] Indeks `Loan(userId, status)` dan `Fine(paid)` ada di migrasi.
- [ ] `canRenew` dari PRD-006 terpasang pada respons.
- [ ] Endpoint terdokumentasi di Swagger.

## 20. Dependensi dan Asumsi

**Dependensi:** F-04, F-05, F-14 (menghasilkan data pinjaman), F-13 (melunasi denda), F-06 dan F-09 (tombol aksi), F-02 (identitas).

**Asumsi**
- Satu anggota memiliki puluhan pinjaman dalam riwayat, sehingga paginasi sederhana cukup.
- Anggota mengakses lewat HP.

## 21. Risiko dan Rilis

| Risiko | Penanganan |
|---|---|
| Estimasi denda disangka nominal final | Teks eksplisit "belum dicatat, final saat dikembalikan" |
| Anggota tidak membuka halaman ini | Spanduk di katalog dan pada alasan penolakan peminjaman |
| Hitungan sisa hari berbeda dengan yang dihitung saat pengembalian | Satu fungsi bersama untuk perhitungan tanggal zona kampus dipakai kedua fitur |

**Rilis:** satu tahap, setelah F-04 sampai F-06 dan F-13.

## 22. Keputusan dan Pertanyaan Terbuka

| ID | Soal | Keputusan |
|---|---|---|
| K-1 | Status terlambat | Dihitung saat dibaca, tidak disimpan |
| K-2 | Ambang peringatan kuning | Sisa 0 sampai 2 hari |
| K-3 | Estimasi denda | Ditampilkan dengan keterangan belum final |
| K-4 | Spanduk peringatan | Ada di `/books` dan `/my-loans` |
| K-5 | Ekspor riwayat | Ditunda |

Tidak ada pertanyaan terbuka.