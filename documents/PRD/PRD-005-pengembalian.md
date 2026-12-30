# PRD-005 — Pengembalian

## 1. Informasi Dokumen

| Item | Isi |
|---|---|
| ID | PRD-005 |
| Versi | 0.1 |
| Status | Draf, menunggu pemeriksaan |
| Tanggal | 2026-12-14 |
| Penanggung jawab | [isi nama penanggung jawab] |
| Fitur | F-05 Pengembalian |
| Proses terkait | P-05 Pengembalian (BPMN P-05) |
| Modul | Sirkulasi (`loans`) |
| Aplikasi | `perpustakaan-api`, `perpustakaan-web` |
| Fitur terkait | F-04 Peminjaman, F-08 Reservasi (antrean), F-13 Kelola denda, F-14 Buku hilang |

## 2. Ringkasan

Anggota menyerahkan buku fisik ke petugas. Petugas memindai QR buku di halaman **Pengembalian**; sistem menutup pinjaman, mencatat petugas yang mengonfirmasi, menghitung denda keterlambatan secara otomatis, lalu memeriksa antrean reservasi. Jika ada yang mengantre, eksemplar langsung ditahan untuk anggota pertama di antrean; jika tidak, eksemplar kembali tersedia. Pengembalian sengaja dikonfirmasi petugas supaya anggota tidak bisa "mengembalikan" buku yang masih dibawa pulang.

## 3. Latar Belakang dan Masalah

- Mencari catatan pinjaman manual lambat, dan hitungan denda sering salah.
- Jika anggota boleh mengembalikan sendiri lewat aplikasi, status bisa berubah padahal buku fisik belum kembali.
- Buku yang baru kembali seharusnya langsung diberikan kepada anggota yang sudah mengantre, bukan dibiarkan di rak tanpa kepastian.
- Pengembalian yang diproses dua kali (klik ganda, dua petugas) tidak boleh membuat denda ganda atau antrean maju dua kali.

## 4. Tujuan

| ID | Tujuan | Ukuran berhasil |
|---|---|---|
| G-1 | Pengembalian cepat | Petugas menyelesaikan satu pengembalian dari pemindaian sampai hasil ≤ 10 detik |
| G-2 | Hanya petugas yang bisa mengonfirmasi | 100% pengembalian tercatat dengan `returnedById` petugas |
| G-3 | Denda akurat | Nominal denda keterlambatan sama dengan hari terlambat x tarif untuk 100% kasus uji |
| G-4 | Tidak ada denda atau antrean ganda | Pengembalian yang sama diproses dua kali menghasilkan paling banyak satu denda dan satu pergerakan antrean |
| G-5 | Antrean bergerak otomatis | Eksemplar yang dikembalikan saat ada antrean selalu berstatus `RESERVED` dan reservasi pertama menjadi `READY` |
| G-6 | Hasil mudah dipahami petugas | Petugas langsung melihat siapa peminjamnya, apakah terlambat, nominal denda, dan nasib buku (ditahan atau tersedia) |

## 5. Scope

**Dikerjakan**
- Halaman `/admin/return` dengan pemindai QR dan input kode manual.
- Endpoint pengembalian oleh petugas, penghitungan denda `LATE`, dan promosi antrean reservasi.
- Daftar ringkas "dikembalikan pada sesi ini" di halaman agar petugas bisa memproses banyak buku berturut-turut.

**Ditunda**
- Pembatalan pengembalian yang salah proses.
- Pencatatan kondisi buku (rusak, halaman hilang) dan denda kerusakan.
- Pengembalian lewat kotak drop atau tanpa petugas.

**Tidak dikerjakan**
- Pembayaran denda (F-13).
- Penandaan buku hilang (F-14).
- Pengembalian yang dilakukan sendiri oleh anggota.

## 6. Pengguna dan Hak Akses

Pengguna: petugas (`STAFF`) dan admin (`ADMIN`). Anggota hanya menyerahkan buku secara fisik dan tidak punya akses ke fitur ini. Endpoint dan halaman hanya untuk `STAFF` dan `ADMIN` (matriks di PRD-002).

## 7. User Story

- **US-1** Sebagai petugas, saya ingin memindai QR buku untuk menutup pinjaman, supaya pengembalian tercatat tanpa mencari catatan manual.
- **US-2** Sebagai petugas, saya ingin melihat langsung nama anggota dan apakah ada denda, supaya bisa memberi tahu anggota saat itu juga.
- **US-3** Sebagai petugas, saya ingin denda keterlambatan dihitung otomatis, supaya tidak ada salah hitung.
- **US-4** Sebagai petugas, saya ingin tahu apakah buku harus ditaruh di rak khusus untuk anggota yang mengantre, supaya reservasi terlayani.
- **US-5** Sebagai petugas, saya ingin memproses banyak buku berturut-turut dengan cepat, supaya antrean di meja tidak menumpuk.
- **US-6** Sebagai anggota yang mengantre, saya ingin buku yang baru kembali langsung ditahan untuk saya, supaya giliran saya terjamin.
- **US-7** Sebagai pengelola, saya ingin tahu siapa petugas yang mengonfirmasi tiap pengembalian, supaya ada akuntabilitas.

## 8. Kebutuhan Fungsional

| ID | Kebutuhan | Story |
|---|---|---|
| FR-1 | Halaman `/admin/return` menampilkan pemindai QR dan kolom kode manual; format kode divalidasi seperti di F-04 (`BK-` + 6 angka) | US-1 |
| FR-2 | Setelah kode terbaca, halaman memanggil `POST /loans/return`; tidak ada langkah konfirmasi tambahan karena petugas sedang memegang buku fisik | US-1, US-5 |
| FR-3 | Server mencari pinjaman `ACTIVE` untuk eksemplar tersebut. Jika tidak ada, respons 409 `NO_ACTIVE_LOAN` | US-1 |
| FR-4 | Pinjaman diubah menjadi `RETURNED` dengan `returnedAt` waktu sekarang dan `returnedById` petugas pemanggil, memakai pembaruan bersyarat (hanya jika masih `ACTIVE`) | US-1, US-7 |
| FR-5 | Jika tanggal kembali (zona waktu kampus) lebih besar dari tanggal jatuh tempo, sistem membuat denda `LATE` sebesar `hari terlambat x tarif per hari`. Jika tidak terlambat, tidak ada denda | US-3 |
| FR-6 | Satu pinjaman hanya boleh punya satu denda (indeks unik `loanId`); pengembalian yang diulang tidak membuat denda kedua | US-3 |
| FR-7 | Setelah pinjaman ditutup, sistem memeriksa reservasi `WAITING` untuk judul itu, diurut dari yang tertua. Jika ada, eksemplar menjadi `RESERVED`, reservasi tertua menjadi `READY` dengan `copyId` dan `expiresAt` (sekarang + 2 hari). Jika tidak ada, eksemplar menjadi `AVAILABLE` | US-4, US-6 |
| FR-8 | Respons sukses berisi: anggota (nama dan NIM), judul, kode eksemplar, tanggal pinjam, jatuh tempo, tanggal kembali, status keterlambatan, hari terlambat, nominal denda, dan nasib buku (`HELD_FOR_RESERVATION` dengan nama anggota penunggu atau `AVAILABLE`) | US-2, US-4 |
| FR-9 | Kartu hasil menonjolkan denda bila ada (nominal besar, warna peringatan) dan menampilkan arahan "Taruh di rak reservasi" bila ditahan | US-2, US-4 |
| FR-10 | Halaman menyimpan daftar hasil pada sesi tersebut (di sisi browser) dan menampilkannya di bawah pemindai; tombol "Kembalikan buku berikutnya" mengosongkan hasil terbaru dan menyiapkan pemindai | US-5 |
| FR-11 | Pengembalian tetap bisa diproses meskipun akun peminjam sudah `INACTIVE` | US-1 |
| FR-12 | Pengembalian yang buku-nya tidak punya pinjaman `ACTIVE` tetapi eksemplarnya berstatus `LOST` ditolak dengan 409 `COPY_MARKED_LOST` (penanganan buku ditemukan kembali belum termasuk) | US-1 |
| FR-13 | Semua perubahan (penutupan pinjaman, denda, status eksemplar, status reservasi) dilakukan dalam satu transaksi | US-3, US-6 |

## 9. Aturan Bisnis

| ID | Aturan |
|---|---|
| BR-1 | Pengembalian hanya sah bila dikonfirmasi petugas atau admin (BR-11 Business Process) |
| BR-2 | Hari terlambat = selisih hari kalender (zona waktu kampus) antara tanggal kembali dan tanggal jatuh tempo, hanya bila tanggal kembali lebih besar. Mengembalikan di hari jatuh tempo tidak terlambat |
| BR-3 | Denda keterlambatan = hari terlambat x `FINE_PER_DAY` (nilai awal Rp1.000) per buku; dihitung dan dikunci saat pengembalian, tidak berubah walau tarif diubah kemudian |
| BR-4 | Denda keterlambatan tidak dibatasi maksimum pada versi ini (lihat pertanyaan terbuka) |
| BR-5 | Antrean reservasi berjalan FIFO berdasarkan `createdAt`; jika sama, berdasarkan `id` |
| BR-6 | Masa tahan eksemplar untuk reservasi `READY` = `RESERVATION_HOLD_DAYS` (nilai awal 2) hari sejak buku dikembalikan |
| BR-7 | Pinjaman yang sudah `RETURNED` atau `LOST` tidak dapat dikembalikan lagi |
| BR-8 | Perhitungan memakai tanggal kalender, bukan jam, agar tidak ada pembulatan jam yang membingungkan |

**Contoh hitungan denda** (jatuh tempo Senin 21 Des, tarif Rp1.000)

| Tanggal kembali | Hari terlambat | Denda |
|---|---|---|
| Sabtu 19 Des | 0 | Rp0 |
| Senin 21 Des, 23.30 | 0 | Rp0 |
| Selasa 22 Des, 00.10 | 1 | Rp1.000 |
| Jumat 25 Des | 4 | Rp4.000 |
| Senin 28 Des | 7 | Rp7.000 |

## 10. Alur

```mermaid
flowchart TD
  A["Anggota menyerahkan buku"] --> B["Petugas memindai QR di /admin/return"]
  B --> C["POST /loans/return"]
  C --> D{"Ada pinjaman ACTIVE untuk eksemplar ini?"}
  D -- tidak --> D1["409: buku tidak sedang dipinjam"]
  D -- ya --> E["Tutup pinjaman, catat petugas"]
  E --> F{"Tanggal kembali melewati jatuh tempo?"}
  F -- ya --> G["Buat denda LATE"]
  F -- tidak --> H["Tanpa denda"]
  G --> I{"Ada reservasi WAITING untuk judul ini?"}
  H --> I
  I -- ya --> J["Eksemplar RESERVED, reservasi tertua jadi READY"]
  I -- tidak --> K["Eksemplar AVAILABLE"]
  J --> L["Tampilkan hasil: denda dan arahan rak"]
  K --> L
```

Proses lengkap per aktor ada di BPMN P-05.

## 11. Data dan API

Tabel: `Loan`, `Fine`, `BookCopy`, `Reservation` (lihat PRD-004 dan PRD-008).

```prisma
enum FineType { LATE LOST }

model Fine {
  id        String    @id @default(uuid())
  type      FineType
  amount    Int                          // dalam rupiah
  paid      Boolean   @default(false)
  paidAt    DateTime?
  paidById  String?
  note      String?
  loanId    String    @unique
  createdAt DateTime  @default(now())
  @@index([paid])
}
```

| Method | Path | Isi | Akses |
|---|---|---|---|
| POST | `/loans/return` | Mengembalikan buku | `STAFF`, `ADMIN` |

Permintaan: `{ "code": "BK-000123" }`

Respons `200`:
```json
{
  "ok": true,
  "member": { "name": "Rina Aulia", "nim": "2412005" },
  "title": "Basis Data Lanjut",
  "code": "BK-000123",
  "borrowedAt": "2026-12-14T02:15:00.000Z",
  "dueDate": "2026-12-21T15:59:59.000Z",
  "returnedAt": "2026-12-25T03:10:00.000Z",
  "daysLate": 4,
  "fine": 4000,
  "outcome": "reserved",
  "reservedFor": "Dimas Putra"
}
```
`fine` bernilai `0` bila tidak terlambat. `outcome` bernilai `late` (ada denda), `reserved` (eksemplar ditahan untuk reservasi berikutnya), atau `available`; `reservedFor` berisi nama pemegang bila `outcome` `reserved`.

Galat: `400 VALIDATION_FAILED`, `404 COPY_NOT_FOUND`, `409 NO_ACTIVE_LOAN`, `409 COPY_MARKED_LOST`, `403` bukan petugas.

**Konfigurasi:** `FINE_PER_DAY=1000`, `RESERVATION_HOLD_DAYS=2`, `APP_TIMEZONE=Asia/Makassar`.

**Langkah transaksi di server**
1. Cari eksemplar berdasarkan kode (404 bila tidak ada).
2. Mulai transaksi. Cari pinjaman `ACTIVE` untuk eksemplar itu.
3. Perbarui pinjaman dengan syarat `status = ACTIVE` (`updateMany`); jika 0 baris berubah, kembalikan 409 `NO_ACTIVE_LOAN`.
4. Hitung hari terlambat; jika lebih dari 0, buat `Fine` (benturan indeks unik `loanId` ditangani sebagai pengembalian ganda, bukan galat server).
5. Panggil `promoteNextForCopy(bookId, copyId)` yang mengambil reservasi `WAITING` tertua (urutan `createdAt`, lalu `id`) dan mengklaimnya dengan `updateMany` bersyarat `status = WAITING`; jika berhasil, ubah ke `READY` dan eksemplar ke `RESERVED`; jika tidak, eksemplar `AVAILABLE`.
6. Selesaikan transaksi.

## 12. Tampilan

**`/admin/return`**
- Pemindai QR dan kolom kode manual di bagian atas.
- Kartu hasil terbaru: nama dan NIM anggota, judul, kode eksemplar, jatuh tempo, tanggal kembali.
  - Bila terlambat: label merah "Terlambat N hari" dan nominal denda besar, dengan teks "Minta anggota membayar ke petugas (menu Denda)".
  - Bila ditahan: label biru "Taruh di rak reservasi, untuk <nama>".
  - Bila tersedia: label hijau "Kembali ke rak".
- Daftar "Dikembalikan pada sesi ini" (judul, anggota, denda) di bawah kartu.
- Keadaan: kamera aktif, memproses, sukses, gagal (pesan dan petunjuk), kamera ditolak (input manual).

Tampilan dapat dipakai di HP dan laptop petugas; tombol berukuran besar.

## 13. Kasus Tidak Normal

| Kasus | Perilaku |
|---|---|
| Kode tidak dikenal | 404 `COPY_NOT_FOUND` |
| Eksemplar tidak sedang dipinjam | 409 `NO_ACTIVE_LOAN`, pesan "Buku ini tidak tercatat sedang dipinjam" |
| Eksemplar berstatus `LOST` | 409 `COPY_MARKED_LOST` |
| Dua petugas memindai buku yang sama bersamaan | Satu sukses; yang lain 409 `NO_ACTIVE_LOAN`; satu denda saja |
| Klik ganda | Sama dengan di atas |
| Dikembalikan tepat pada hari jatuh tempo | Tanpa denda |
| Dikembalikan setelah tengah malam hari berikutnya | 1 hari terlambat |
| Zona waktu: kembali pukul 23.50 WITA yang bertepatan 15.50 UTC | Dihitung dengan tanggal zona waktu kampus |
| Anggota `INACTIVE` mengembalikan buku | Diproses normal |
| Judul sudah dihapus (soft delete) | Pengembalian tetap diproses |
| Beberapa reservasi menunggu | Hanya yang tertua menjadi `READY`; sisanya tetap `WAITING` |
| Reservasi tertua dibatalkan bersamaan dengan pengembalian | Pembaruan bersyarat memastikan reservasi yang sudah `CANCELLED` dilewati dan yang berikutnya dipilih |
| Gagal di tengah transaksi | Tidak ada perubahan sebagian |
| Jaringan putus setelah memindai | Pesan "Status tidak pasti"; petugas memeriksa lewat daftar Pinjaman; tidak ada pengiriman ulang otomatis |

## 14. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan | Target |
|---|---|---|---|
| NFR-1 | Performa | `POST /loans/return` | ≤ 800 ms p95 |
| NFR-2 | Performa | Waktu dari pemindaian sampai kartu hasil | ≤ 2 detik pada jaringan normal |
| NFR-3 | Konkurensi | Pengembalian bersamaan atas pinjaman yang sama | Tepat satu berhasil; satu denda; satu promosi antrean |
| NFR-4 | Integritas | Penutupan pinjaman, denda, status eksemplar, dan reservasi | Satu transaksi |
| NFR-5 | Keamanan | Hanya `STAFF` dan `ADMIN`; identitas petugas dari token | Anggota mendapat 403 |
| NFR-6 | Keandalan | Tidak ada pengiriman ulang otomatis saat jaringan gagal | Mencegah pemrosesan ganda |
| NFR-7 | Aksesibilitas | Tombol dan hasil terbaca jelas di HP dan laptop | Lolos pemeriksaan manual |
| NFR-8 | Akurasi uang | Nominal disimpan sebagai bilangan bulat rupiah | Tidak ada pecahan |
| NFR-9 | Pembatasan | 120 pengembalian per menit per petugas | Kelebihan 429 |

## 15. Keamanan dan Privasi

| Ancaman | Penanganan |
|---|---|
| Anggota mengembalikan buku yang masih dibawa | Hanya petugas yang dapat memproses (BR-1, NFR-5) |
| Petugas menutup pinjaman tanpa jejak | `returnedById` selalu dicatat (G-2) |
| Denda ganda lewat permintaan berulang | Indeks unik `loanId` dan pembaruan bersyarat |
| Manipulasi tanggal dari klien | Waktu kembali selalu waktu server; tidak diterima dari permintaan |
| Anggota melihat data anggota lain | Kartu hasil hanya ada di halaman petugas |

**Privasi:** kartu hasil memuat nama dan NIM peminjam; hanya terlihat oleh petugas dan admin, dan tidak ditulis ke log.

## 16. Pemantauan dan Logging

| Kejadian | Isi log |
|---|---|
| Pengembalian berhasil | ID pinjaman, ID petugas, terlambat atau tidak |
| Denda dibuat | ID denda, tipe, nominal |
| Antrean maju | ID reservasi, ID eksemplar |
| Penolakan | Kode alasan |

Diperhatikan: jumlah pengembalian terlambat per hari, dan penolakan `NO_ACTIVE_LOAN` (tanda QR tertukar atau data tidak sinkron).

## 17. Strategi Pengujian dan Test Case

| Tingkat | Cakupan |
|---|---|
| Unit backend | Perhitungan hari terlambat (batas hari, zona waktu), nominal denda, pemilihan reservasi |
| Integrasi API | Pengembalian tepat waktu, terlambat, dengan dan tanpa antrean |
| Konkurensi | Dua petugas bersamaan, klik ganda, pembatalan reservasi saat pengembalian |
| Unit frontend | Kartu hasil, daftar sesi |
| Manual | Alur dengan HP dan buku fisik bersticker |

| ID | Skenario | Hasil yang diharapkan | AC |
|---|---|---|---|
| TC-1 | Kembalikan buku tepat waktu, tanpa antrean | `RETURNED`; tanpa denda; eksemplar `AVAILABLE` | AC-1, AC-2 |
| TC-2 | Kembalikan pada hari jatuh tempo pukul 23.30 | Tanpa denda | AC-3 |
| TC-3 | Kembalikan 1, 4, dan 7 hari terlambat | Denda Rp1.000, Rp4.000, Rp7.000 | AC-4 |
| TC-4 | Ubah tarif lalu cek denda lama | Nominal lama tidak berubah | AC-5 |
| TC-5 | Kembalikan saat ada 2 reservasi `WAITING` | Eksemplar `RESERVED`; reservasi tertua `READY` dengan `expiresAt` +2 hari; yang kedua tetap `WAITING` | AC-6 |
| TC-6 | Kembalikan eksemplar tanpa pinjaman aktif | 409 `NO_ACTIVE_LOAN` | AC-7 |
| TC-7 | Kembalikan eksemplar `LOST` | 409 `COPY_MARKED_LOST` | AC-7 |
| TC-8 | Dua petugas memindai buku yang sama bersamaan | Satu sukses, satu 409; satu denda | AC-8 |
| TC-9 | Klik ganda | Sama dengan TC-8 | AC-8 |
| TC-10 | Anggota memanggil endpoint | 403 | AC-9 |
| TC-11 | Periksa `returnedById` setelah pengembalian | Terisi ID petugas | AC-10 |
| TC-12 | Pinjaman anggota `INACTIVE` | Diproses normal | AC-11 |
| TC-13 | Reservasi tertua dibatalkan bersamaan dengan pengembalian | Reservasi berikutnya yang menjadi `READY`; tanpa galat | AC-12 |
| TC-14 | Simulasi galat di tengah transaksi | Tidak ada perubahan sebagian | AC-13 |
| TC-15 | Uji tanggal: kembali 00.10 hari berikutnya zona kampus (UTC masih hari yang sama) | 1 hari terlambat | AC-4 |
| TC-16 | Periksa kartu hasil untuk tiga keadaan (terlambat, ditahan, tersedia) | Label dan arahan sesuai | AC-14 |
| TC-17 | Proses 5 buku berturut-turut | Daftar sesi berisi 5 entri | AC-15 |
| TC-18 | Ukur waktu respons | Memenuhi NFR-1 | AC-16 |
| TC-19 | Kirim waktu kembali palsu dalam permintaan | Diabaikan | AC-17 |

## 18. Acceptance Criteria

| ID | Kriteria | Kebutuhan |
|---|---|---|
| AC-1 | Pengembalian menutup pinjaman dan mengubah status eksemplar sesuai antrean | FR-3, FR-4, FR-7 |
| AC-2 | Pengembalian tepat waktu tidak menghasilkan denda | FR-5 |
| AC-3 | Hari jatuh tempo bukan terlambat | BR-2 |
| AC-4 | Hitungan denda mengikuti hari kalender zona kampus | FR-5, BR-2, BR-3, G-3 |
| AC-5 | Nominal denda terkunci saat dibuat | BR-3 |
| AC-6 | Antrean bergerak FIFO dan hanya satu reservasi menjadi `READY` | FR-7, BR-5, G-5 |
| AC-7 | Pengembalian tanpa pinjaman aktif atau untuk eksemplar `LOST` ditolak | FR-3, FR-12 |
| AC-8 | Pengembalian bersamaan atau ganda menghasilkan satu denda dan satu pergerakan antrean | FR-6, NFR-3, G-4 |
| AC-9 | Anggota tidak bisa mengembalikan | NFR-5, BR-1 |
| AC-10 | Petugas pengonfirmasi tercatat | FR-4, G-2 |
| AC-11 | Akun peminjam nonaktif tidak menghalangi pengembalian | FR-11 |
| AC-12 | Pergantian antrean saat pembatalan bersamaan tertangani | FR-7, NFR-3 |
| AC-13 | Kegagalan tidak meninggalkan data setengah jadi | FR-13, NFR-4 |
| AC-14 | Kartu hasil menampilkan denda, nasib buku, dan data anggota | FR-8, FR-9, G-6 |
| AC-15 | Daftar sesi mendukung pengembalian beruntun | FR-10 |
| AC-16 | Waktu respons memenuhi target | NFR-1, NFR-2, G-1 |
| AC-17 | Waktu kembali selalu dari server | Bagian 15 |

## 19. Definition of Done

- [ ] Semua FR dan NFR terpenuhi, semua AC lolos.
- [ ] Test unit, integrasi, konkurensi, dan frontend lolos.
- [ ] Uji manual TC-1 sampai TC-19 dicatat hasilnya, termasuk dengan HP dan buku bersticker.
- [ ] `ReservationQueueService.promoteNext` dipakai bersama dengan PRD-008 dan PRD-010.
- [ ] Endpoint terdokumentasi di Swagger.

## 20. Dependensi dan Asumsi

**Dependensi:** F-04 (membuat pinjaman), F-08 (`promoteNext` dan status reservasi), F-13 (membayar denda), F-11 (QR di buku), F-02 (peran petugas).

**Asumsi**
- Buku yang dikembalikan sudah bersticker QR yang terbaca.
- Pembayaran denda dilakukan di meja yang sama setelah pengembalian.
- Zona waktu kampus WITA (perlu dikonfirmasi).

## 21. Risiko dan Rilis

| Risiko | Penanganan |
|---|---|
| Petugas salah memindai buku lain | Kartu hasil menampilkan judul dan anggota; pembatalan pengembalian ditunda sehingga dicatat sebagai risiko |
| Buku yang ditahan diletakkan kembali di rak umum | Arahan jelas pada kartu hasil; eksemplar tetap `RESERVED` sehingga anggota lain tidak bisa meminjamnya |
| Denda menumpuk tanpa batas | Pertanyaan terbuka tentang batas maksimum |
| Salah hitung karena zona waktu | Satu sumber konfigurasi `APP_TIMEZONE` dan uji khusus pergantian hari |

**Rilis:** satu tahap bersama F-08 dan F-13.

## 22. Keputusan dan Pertanyaan Terbuka

| ID | Soal | Keputusan |
|---|---|---|
| K-1 | Siapa yang mengonfirmasi pengembalian | Petugas atau admin saja |
| K-2 | Dasar hitung keterlambatan | Hari kalender zona waktu kampus, bukan jam |
| K-3 | Denda terkunci saat dibuat | Ya |
| K-4 | Pembatalan pengembalian | Ditunda |
| K-5 | Kerusakan buku | Ditunda |
| K-6 | Pengiriman ulang otomatis | Tidak dilakukan |

**Pertanyaan terbuka:** apakah denda keterlambatan perlu dibatasi maksimum (usulan: tidak melebihi harga buku)? Pada versi ini tidak dibatasi.