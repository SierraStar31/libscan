# PRD-015 — Dashboard

## 1. Informasi Dokumen

| Item | Isi |
|---|---|
| ID | PRD-015 |
| Versi | 0.1 |
| Status | Draf, menunggu pemeriksaan |
| Tanggal | 2026-12-14 |
| Penanggung jawab | [isi nama penanggung jawab] |
| Fitur | F-15 Dashboard |
| Proses terkait | Pendukung seluruh proses sirkulasi (tidak punya diagram BPMN sendiri) |
| Modul | Dashboard (`admin/dashboard`) |
| Aplikasi | `perpustakaan-api`, `perpustakaan-web` |
| Fitur terkait | F-12 Pantau pinjaman, F-13 Kelola denda, F-08 Reservasi, F-10 Manajemen koleksi, F-16 Kelola akun |

## 2. Ringkasan

Halaman awal petugas dan admin yang merangkum kondisi perpustakaan dalam satu layar: berapa buku sedang dipinjam, berapa yang terlambat, berapa denda belum lunas, buku apa yang paling banyak dipinjam, tren peminjaman 30 hari terakhir, dan hal-hal yang perlu ditindaklanjuti hari ini. Dashboard hanya membaca data dan setiap angka dapat diklik untuk menuju daftar rinci di fitur terkait.

## 3. Latar Belakang dan Masalah

- Petugas dan admin harus membuka beberapa halaman untuk mengetahui kondisi perpustakaan.
- Tanpa ringkasan, masalah seperti lonjakan keterlambatan, denda menumpuk, atau buku populer tanpa stok baru terlambat disadari.
- Keputusan pengadaan buku membutuhkan data buku mana yang paling sering dipinjam dan paling banyak diantre.
- Definisi angka harus konsisten dengan halaman lain; jika dashboard berkata 6 terlambat sedangkan daftar menampilkan 5, kepercayaan hilang.

## 4. Tujuan

| ID | Tujuan | Ukuran berhasil |
|---|---|---|
| G-1 | Gambaran kondisi dalam sekali lihat | Semua kartu ringkasan tampil dalam satu layar tanpa menggulir pada laptop |
| G-2 | Angka konsisten | Setiap angka sama dengan hasil filter yang dituju pada halaman terkait |
| G-3 | Tindak lanjut cepat | Setiap kartu dan daftar "perlu perhatian" menautkan ke halaman rinci yang sudah terfilter |
| G-4 | Wawasan pengadaan | Daftar buku terpopuler dan terbanyak diantre tersedia untuk periode yang dapat dipilih |
| G-5 | Cepat dimuat | Dashboard selesai tampil ≤ 3 detik pada 10.000 pinjaman |
| G-6 | Hanya petugas | 0 akses anggota |

## 5. Scope

**Dikerjakan**
- Kartu ringkasan koleksi, sirkulasi, denda, reservasi, dan anggota.
- Daftar "Perlu perhatian": pinjaman terlambat terlama, jatuh tempo hari ini, reservasi yang segera hangus.
- Buku terpopuler dan buku dengan antrean terpanjang.
- Grafik tren peminjaman dan pengembalian per hari selama 30 hari terakhir.
- Pemilihan periode (7, 30, 90 hari) untuk buku terpopuler dan tren.

**Ditunda**
- Ekspor laporan (PDF, Excel).
- Perbandingan antar periode dan grafik lanjutan.
- Dashboard khusus anggota.

**Tidak dikerjakan**
- Prediksi atau analitik lanjutan.
- Pengaturan tampilan yang dipersonalisasi.

## 6. Pengguna dan Hak Akses

Pengguna: petugas (`STAFF`) dan admin (`ADMIN`). Admin melihat tambahan kartu anggota; petugas tidak. Anggota tidak memiliki akses.

## 7. User Story

- **US-1** Sebagai petugas, saya ingin melihat ringkasan kondisi perpustakaan saat membuka aplikasi, supaya tahu apa yang perlu ditangani.
- **US-2** Sebagai petugas, saya ingin melihat daftar pinjaman terlambat teratas dan yang jatuh tempo hari ini, supaya bisa menindaklanjuti.
- **US-3** Sebagai petugas, saya ingin mengetahui jumlah dan nominal denda belum lunas, supaya tahu piutang.
- **US-4** Sebagai admin, saya ingin melihat buku yang paling sering dipinjam dan diantre, supaya bisa memutuskan pengadaan eksemplar tambahan.
- **US-5** Sebagai admin, saya ingin melihat tren peminjaman, supaya memahami pola penggunaan.
- **US-6** Sebagai petugas, saya ingin klik angka untuk melihat daftarnya, supaya tidak mencari lagi.
- **US-7** Sebagai admin, saya ingin melihat jumlah anggota aktif dan yang belum diverifikasi, supaya memantau pertumbuhan.

## 8. Kebutuhan Fungsional

| ID | Kebutuhan | Story |
|---|---|---|
| FR-1 | `GET /admin/dashboard/summary` mengembalikan seluruh angka kartu dalam satu respons | US-1 |
| FR-2 | Kartu **Koleksi**: jumlah judul aktif, jumlah eksemplar beredar, dan rincian eksemplar tersedia, dipinjam, ditahan, hilang | US-1 |
| FR-3 | Kartu **Sirkulasi**: pinjaman aktif, terlambat, jatuh tempo hari ini, dipinjam hari ini, dikembalikan hari ini | US-1 |
| FR-4 | Kartu **Denda**: total nominal belum lunas, jumlah denda belum lunas, anggota berdenda, dilunasi 7 hari terakhir | US-3 |
| FR-5 | Kartu **Reservasi**: jumlah `WAITING`, jumlah `READY`, dan jumlah `READY` yang hangus dalam 24 jam | US-1 |
| FR-6 | Kartu **Anggota** (khusus admin): anggota `ACTIVE`, `PENDING`, `INACTIVE`, dan pendaftar baru 7 hari terakhir | US-7 |
| FR-7 | `GET /admin/dashboard/attention` mengembalikan daftar perlu perhatian: 5 pinjaman terlambat terlama, 5 pinjaman jatuh tempo hari ini, dan 5 reservasi `READY` yang paling segera hangus | US-2 |
| FR-8 | `GET /admin/dashboard/top-books?range=7d\|30d\|90d&limit=` mengembalikan buku terpopuler berdasarkan jumlah pinjaman dalam periode | US-4 |
| FR-9 | `GET /admin/dashboard/most-reserved` mengembalikan judul dengan reservasi `WAITING` terbanyak beserta jumlah eksemplar beredarnya | US-4 |
| FR-10 | `GET /admin/dashboard/trend?range=7d\|30d\|90d` mengembalikan jumlah peminjaman dan pengembalian per hari (zona waktu kampus) dengan hari tanpa data bernilai 0 | US-5 |
| FR-11 | Setiap kartu dan baris daftar menautkan ke halaman terkait dengan filter yang sesuai (misalnya kartu Terlambat ke `/admin/loans?overdue=true`) | US-6 |
| FR-12 | Pemilih periode memengaruhi buku terpopuler dan tren; periode awal 30 hari | US-4 |
| FR-13 | Tombol Muat ulang dan keterangan "Diperbarui pukul HH.MM" | US-1 |
| FR-14 | Tiap bagian (kartu, daftar, grafik) dimuat dan gagal sendiri sehingga kegagalan satu bagian tidak mengosongkan seluruh halaman | US-1 |
| FR-15 | Hanya `STAFF` dan `ADMIN` yang dapat memanggil endpoint; kartu Anggota hanya dikirim untuk `ADMIN` | US-7 |

## 9. Aturan Bisnis

| ID | Aturan (definisi angka) |
|---|---|
| BR-1 | Judul aktif = `Book` dengan `deletedAt` kosong |
| BR-2 | Eksemplar beredar = `BookCopy` bukan `LOST` pada judul aktif; tersedia = `AVAILABLE`; dipinjam = `BORROWED`; ditahan = `RESERVED`; hilang = `LOST` |
| BR-3 | Pinjaman aktif = `ACTIVE`; terlambat = `ACTIVE` dan jatuh tempo sebelum sekarang; jatuh tempo hari ini = `ACTIVE` dengan tanggal jatuh tempo (zona kampus) hari ini |
| BR-4 | Dipinjam hari ini dan dikembalikan hari ini dihitung dari `borrowedAt` dan `returnedAt` pada hari kalender zona kampus |
| BR-5 | Denda belum lunas = `Fine` dengan `paid = false`; anggota berdenda = anggota dengan minimal satu denda belum lunas |
| BR-6 | Reservasi `READY` hangus dalam 24 jam = `READY` dengan `expiresAt` dalam 24 jam ke depan |
| BR-7 | Popularitas = jumlah pinjaman (termasuk perpanjangan tidak dihitung) pada `borrowedAt` dalam periode; hasil diurut dari terbanyak, lalu judul A-Z |
| BR-8 | Tren dikelompokkan per hari kalender zona waktu kampus |
| BR-9 | Seluruh definisi di atas identik dengan yang dipakai halaman terkait (PRD-007, PRD-008, PRD-012, PRD-013) dan dipusatkan pada satu modul kueri bersama |
| BR-10 | Dashboard hanya membaca; tidak ada perubahan data |

## 10. Alur

```mermaid
flowchart TD
  A["Petugas atau admin masuk"] --> B["Dialihkan ke /admin/dashboard"]
  B --> C["Muat paralel: summary, attention, top-books, most-reserved, trend"]
  C --> D["Tampilkan kartu, daftar perlu perhatian, grafik"]
  D --> E{"Klik apa?"}
  E -- "kartu atau baris" --> F["Halaman rinci dengan filter (F-12, F-13, F-10, F-16)"]
  E -- "ganti periode" --> G["Muat ulang top-books dan trend"]
  E -- "Muat ulang" --> C
```

**Contoh kartu Sirkulasi:** pinjaman aktif 42, terlambat 6, jatuh tempo hari ini 3, dipinjam hari ini 5, dikembalikan hari ini 8. Mengklik "6" membuka `/admin/loans?overdue=true` yang menampilkan tepat 6 pinjaman (selama tidak ada perubahan di antaranya).

## 11. Data dan API

Tidak ada tabel baru; kueri agregat pada `Book`, `BookCopy`, `Loan`, `Fine`, `Reservation`, `User`. Indeks yang dipakai: `Loan(status)`, `Loan(dueDate)`, `Loan(borrowedAt)`, `Loan(returnedAt)`, `Fine(paid)`, `Reservation(status, expiresAt)`, `BookCopy(bookId, status)`. Tambahkan `Loan(borrowedAt)` dan `Loan(returnedAt)` pada migrasi bila belum ada.

| Method | Path | Isi | Akses |
|---|---|---|---|
| GET | `/admin/dashboard/summary` | Angka kartu | `STAFF`, `ADMIN` |
| GET | `/admin/dashboard/attention` | Daftar perlu perhatian | `STAFF`, `ADMIN` |
| GET | `/admin/dashboard/top-books` | Buku terpopuler | `STAFF`, `ADMIN` |
| GET | `/admin/dashboard/most-reserved` | Judul paling banyak diantre | `STAFF`, `ADMIN` |
| GET | `/admin/dashboard/trend` | Tren harian | `STAFF`, `ADMIN` |

**`GET /admin/dashboard/summary`**
```json
{
  "generatedAt": "2026-12-14T02:30:00.000Z",
  "collection": { "titles": 312, "copiesInCirculation": 540, "available": 410, "borrowed": 118, "reserved": 8, "lost": 4 },
  "circulation": { "activeLoans": 42, "overdue": 6, "dueToday": 3, "borrowedToday": 5, "returnedToday": 8 },
  "fines": { "unpaidTotal": 215000, "unpaidCount": 14, "membersWithUnpaid": 11, "paidLast7DaysTotal": 96000 },
  "reservations": { "waiting": 7, "ready": 3, "readyExpiringIn24h": 1 },
  "members": { "active": 480, "pending": 21, "inactive": 3, "newLast7Days": 17 }
}
```
Bidang `members` hanya ada untuk `ADMIN`.

**`GET /admin/dashboard/attention`**
```json
{
  "overdueOldest": [ { "loanId": "c9d0...", "member": "Rina Aulia", "nim": "2412005",
                       "title": "Basis Data Lanjut", "daysLate": 9, "estimatedFine": 9000 } ],
  "dueToday": [ { "loanId": "...", "member": "...", "title": "..." } ],
  "reservationsExpiring": [ { "reservationId": "...", "title": "...", "expiresAt": "..." } ]
}
```

**`GET /admin/dashboard/top-books`** → `[{ "bookId": "...", "title": "...", "author": "...", "loanCount": 14 }, ...]` (awal `limit` 10, maksimal 20).

**`GET /admin/dashboard/most-reserved`** → `[{ "bookId": "...", "title": "...", "waiting": 5, "copiesInCirculation": 2 }, ...]`.

**`GET /admin/dashboard/trend`** → `{ "range": "30d", "points": [ { "date": "2026-11-15", "borrowed": 6, "returned": 4 }, ... ] }`.

Galat: `400` (parameter `range` tidak valid), `403`.

## 12. Tampilan

**`/admin/dashboard`** (halaman awal setelah login petugas dan admin)
- Baris kartu: Koleksi, Sirkulasi, Denda, Reservasi (dan Anggota untuk admin). Kartu Terlambat dan Denda berwarna peringatan bila angkanya lebih dari 0.
- Bagian **Perlu perhatian**: tiga daftar pendek dengan tautan "Lihat semua".
- **Tren peminjaman**: grafik garis dua seri (dipinjam dan dikembalikan) dengan pemilih periode.
- **Buku terpopuler** dan **Paling banyak diantre**: tabel kecil.
- Tombol Muat ulang dan keterangan waktu pembaruan.
- Keadaan memuat (kerangka per bagian), kosong ("Belum ada data"), dan gagal per bagian dengan tombol Coba lagi.

Tata letak: laptop menampilkan kartu dalam satu baris; HP menumpuk menjadi satu kolom. Grafik dilengkapi tabel data alternatif untuk pembaca layar.

## 13. Kasus Tidak Normal

| Kasus | Perilaku |
|---|---|
| Belum ada data (instalasi baru) | Semua angka 0; grafik menampilkan garis datar; daftar kosong dengan teks penjelas |
| `range` tidak valid | 400 |
| Satu endpoint gagal | Bagian itu menampilkan galat; yang lain tetap tampil |
| Judul dihapus (soft delete) yang masih punya pinjaman | Tidak dihitung di "judul aktif"; tetap muncul pada riwayat pinjaman |
| Anggota `INACTIVE` dengan pinjaman terlambat | Tetap dihitung pada pinjaman terlambat |
| Dua judul dengan jumlah pinjaman sama | Diurut judul A-Z |
| Angka berubah saat halaman terbuka | Berubah setelah Muat ulang; keterangan waktu menunjukkan usia data |
| Pergantian hari saat halaman terbuka | "Hari ini" mengikuti hari kalender zona kampus saat data dimuat ulang |
| Petugas membuka kartu Anggota | Tidak ditampilkan dan data anggota tidak dikirim |
| Anggota atau tanpa login | 403 atau 401 |
| Data besar | Kueri agregat berindeks; tidak ada pemuatan seluruh tabel ke memori |

## 14. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan | Target |
|---|---|---|---|
| NFR-1 | Performa | `GET /admin/dashboard/summary` pada 10.000 pinjaman | ≤ 800 ms p95 |
| NFR-2 | Performa | Endpoint lainnya | ≤ 600 ms p95 |
| NFR-3 | Performa | Halaman selesai tampil | ≤ 3 detik |
| NFR-4 | Konsistensi | Definisi angka dipusatkan pada satu modul kueri | Angka sama dengan hasil halaman terkait |
| NFR-5 | Keamanan | Hanya `STAFF` dan `ADMIN`; kartu anggota hanya `ADMIN` | Anggota mendapat 403 |
| NFR-6 | Integritas | Hanya membaca | 0 baris ditulis |
| NFR-7 | Keandalan | Bagian gagal sendiri | Kegagalan satu bagian tidak merusak lainnya |
| NFR-8 | Aksesibilitas | Grafik punya alternatif tabel; warna disertai teks | Lolos pemeriksaan manual |
| NFR-9 | Efisiensi | Pemuatan paralel dan tanpa kueri N+1 | Satu kueri agregat per kelompok angka |

## 15. Keamanan dan Privasi

| Ancaman | Penanganan |
|---|---|
| Anggota membuka data operasional | Penjaga peran (NFR-5) |
| Petugas melihat data anggota yang tidak perlu | Kartu Anggota hanya untuk admin; daftar perlu perhatian hanya memuat nama dan NIM (BR-6 PRD-012) |
| Kueri berat disalahgunakan untuk membebani server | Pembatasan laju dan batas `limit` |
| Angka menyesatkan karena definisi berbeda | Modul kueri bersama (BR-9) |

**Privasi:** dashboard menampilkan data agregat; hanya daftar perlu perhatian yang memuat nama dan NIM.

## 16. Pemantauan dan Logging

Log permintaan biasa. Diperhatikan: waktu respons endpoint dashboard dan kegagalan kueri agregat. Tidak ada alert baru.

## 17. Strategi Pengujian dan Test Case

| Tingkat | Cakupan |
|---|---|
| Unit backend | Setiap kueri agregat terhadap data uji kecil dengan hasil yang dihitung manual |
| Integrasi API | Peran, parameter, perbedaan `STAFF` dan `ADMIN` |
| Konsistensi | Angka dashboard dibandingkan dengan hasil filter halaman terkait |
| Performa | Data uji 10.000 pinjaman |
| Unit frontend | Kartu, tautan, pemilih periode, keadaan gagal per bagian |

| ID | Skenario | Hasil yang diharapkan | AC |
|---|---|---|---|
| TC-1 | Data uji kecil dengan angka yang diketahui | Setiap kartu sama dengan hitungan manual | AC-1 |
| TC-2 | Bandingkan "Terlambat" dengan `/admin/loans?overdue=true` | Jumlah sama | AC-2 |
| TC-3 | Bandingkan denda belum lunas dengan `/admin/fines` | Jumlah dan total sama | AC-2 |
| TC-4 | Eksemplar `LOST` ada | Tidak dihitung beredar; muncul pada "hilang" | AC-3 |
| TC-5 | Judul tersembunyi | Tidak dihitung pada judul aktif | AC-3 |
| TC-6 | Klik tiap kartu | Menuju halaman terfilter yang benar | AC-4 |
| TC-7 | Daftar perlu perhatian | Lima terlambat terlama, lima jatuh tempo hari ini, lima reservasi paling segera hangus | AC-5 |
| TC-8 | Top books periode 7, 30, 90 hari | Hasil sesuai jumlah pinjaman periode; urutan seri benar | AC-6 |
| TC-9 | Judul paling banyak diantre | Sesuai jumlah `WAITING` | AC-7 |
| TC-10 | Tren 30 hari | 30 titik; hari kosong bernilai 0; pengelompokan zona kampus | AC-8 |
| TC-11 | Instalasi kosong | Semua 0 dan keadaan kosong | AC-9 |
| TC-12 | `range=abc` | 400 | AC-10 |
| TC-13 | Matikan satu endpoint | Bagian itu gagal; lainnya tampil | AC-11 |
| TC-14 | Petugas memanggil summary | Tanpa bidang `members` | AC-12 |
| TC-15 | Admin memanggil summary | Dengan bidang `members` | AC-12 |
| TC-16 | Anggota memanggil endpoint | 403 | AC-13 |
| TC-17 | Ukur waktu respons dan tampil dengan 10.000 pinjaman | Memenuhi NFR-1 sampai NFR-3 | AC-14 |
| TC-18 | Tren dengan peminjaman pukul 23.50 WITA | Dihitung pada tanggal zona kampus | AC-8 |
| TC-19 | Tampilan 360 px dan pembaca layar pada grafik | Kolom tunggal; tabel alternatif tersedia | AC-15 |

## 18. Acceptance Criteria

| ID | Kriteria | Kebutuhan |
|---|---|---|
| AC-1 | Angka kartu sesuai definisi dan data | FR-2 sampai FR-6, BR-1 sampai BR-6 |
| AC-2 | Angka dashboard sama dengan halaman terkait | BR-9, NFR-4, G-2 |
| AC-3 | Eksemplar hilang dan judul tersembunyi dihitung dengan benar | BR-1, BR-2 |
| AC-4 | Kartu dan baris menautkan ke halaman terfilter yang tepat | FR-11, G-3 |
| AC-5 | Daftar perlu perhatian benar | FR-7 |
| AC-6 | Buku terpopuler sesuai periode | FR-8, BR-7, G-4 |
| AC-7 | Judul paling banyak diantre benar | FR-9 |
| AC-8 | Tren harian benar dan mengikuti zona kampus | FR-10, BR-8 |
| AC-9 | Keadaan kosong tertangani | Bagian 13 |
| AC-10 | Parameter tidak valid ditolak | Bagian 11 |
| AC-11 | Kegagalan satu bagian tidak merusak yang lain | FR-14, NFR-7 |
| AC-12 | Kartu anggota hanya untuk admin | FR-6, FR-15 |
| AC-13 | Anggota tidak memiliki akses | NFR-5, G-6 |
| AC-14 | Waktu respons dan tampil memenuhi target | NFR-1 sampai NFR-3, G-5 |
| AC-15 | Grafik dan kartu dapat diakses di HP dan oleh pembaca layar | NFR-8 |

## 19. Definition of Done

- [ ] Semua FR dan NFR terpenuhi, semua AC lolos.
- [ ] Test unit, integrasi, konsistensi, performa, dan frontend lolos.
- [ ] Uji manual TC-1 sampai TC-19 dicatat hasilnya.
- [ ] Modul kueri bersama dipakai oleh dashboard dan halaman terkait.
- [ ] Indeks `Loan(borrowedAt)` dan `Loan(returnedAt)` ada di migrasi.
- [ ] Endpoint terdokumentasi di Swagger.

## 20. Dependensi dan Asumsi

**Dependensi:** F-04, F-05, F-08, F-10, F-13, F-14 (menghasilkan data), F-12 dan F-13 dan F-16 (halaman tujuan tautan), F-02 (peran dan pengalihan awal), pustaka grafik (misalnya Recharts).

**Asumsi**
- Data di kisaran puluhan ribu pinjaman; kueri agregat langsung ke database cukup tanpa cache.
- Petugas membuka dashboard di awal tugas dan memuat ulang bila perlu.

## 21. Risiko dan Rilis

| Risiko | Penanganan |
|---|---|
| Definisi angka berbeda antar halaman | Modul kueri bersama dan uji konsistensi |
| Kueri agregat melambat | Indeks, pengukuran pada NFR-1; bila perlu cache pendek 60 detik |
| Grafik tidak terbaca di HP | Tampilan kolom tunggal dan tabel alternatif |
| Angka terlihat basi | Keterangan waktu pembaruan dan tombol Muat ulang |

**Rilis:** satu tahap setelah fitur sirkulasi, denda, dan reservasi.

## 22. Keputusan dan Pertanyaan Terbuka

| ID | Soal | Keputusan |
|---|---|---|
| K-1 | Pembaruan data | Saat dimuat atau Muat ulang manual; tanpa pembaruan otomatis |
| K-2 | Sumber angka | Kueri langsung ke database tanpa cache pada versi ini |
| K-3 | Kartu anggota | Khusus admin |
| K-4 | Ukuran popularitas | Jumlah pinjaman dalam periode |
| K-5 | Ekspor | Ditunda |
| K-6 | Halaman awal petugas dan admin | `/admin/dashboard` |

Tidak ada pertanyaan terbuka.