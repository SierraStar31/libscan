# PRD-014 — Penanganan Buku Hilang

## 1. Informasi Dokumen

| Item | Isi |
|---|---|
| ID | PRD-014 |
| Versi | 0.1 |
| Status | Draf, menunggu pemeriksaan |
| Tanggal | 2026-12-14 |
| Penanggung jawab | [isi nama penanggung jawab] |
| Fitur | F-14 Penanganan buku hilang |
| Proses terkait | P-12 Penanganan Buku Hilang (BPMN P-12) |
| Modul | Sirkulasi (`loans`) |
| Aplikasi | `perpustakaan-api`, `perpustakaan-web` |
| Fitur terkait | F-12 Pantau pinjaman (tempat tombol berada), F-13 Kelola denda, F-08 Reservasi, F-10 Manajemen koleksi |

## 2. Ringkasan

Jika anggota melaporkan buku pinjamannya hilang, petugas membuka pinjaman itu dan menekan **Tandai Hilang**. Sistem dalam satu transaksi mengubah pinjaman dan eksemplar menjadi `LOST`, lalu membuat denda bertipe `LOST` sebesar **harga buku**. Eksemplar itu keluar dari peredaran, kerugian tercatat sebagai denda yang dibayar tunai (F-13), dan anggota tidak dapat meminjam lagi sampai denda lunas. Denda keterlambatan tidak ditambahkan.

## 3. Latar Belakang dan Masalah

- Buku yang hilang tidak boleh terus tercatat "sedang dipinjam" karena menyesatkan katalog, antrean, dan perhitungan keterlambatan.
- Tanpa aturan nilai yang jelas, penggantian buku hilang tidak seragam dan memicu sengketa.
- Eksemplar yang hilang harus berhenti dihitung sebagai stok, tetapi riwayatnya harus tetap ada.
- Penandaan keliru (salah pinjaman) berdampak besar karena membuat denda sebesar harga buku; perlu pengaman konfirmasi.

## 4. Tujuan

| ID | Tujuan | Ukuran berhasil |
|---|---|---|
| G-1 | Buku hilang keluar dari peredaran | 100% eksemplar yang ditandai hilang berstatus `LOST` dan tidak dihitung sebagai stok |
| G-2 | Denda seragam | Denda `LOST` selalu sama dengan harga buku saat ditandai |
| G-3 | Atomik | Pinjaman, eksemplar, dan denda berubah bersamaan atau tidak sama sekali |
| G-4 | Tidak ada penandaan ganda | Penandaan berulang atau bersamaan menghasilkan satu denda |
| G-5 | Antrean tidak rusak | Reservasi yang terdampak kembali ke antrean dengan benar |
| G-6 | Akuntabilitas | 100% penandaan mencatat petugas dan waktu |

## 5. Scope

**Dikerjakan**
- Endpoint dan dialog Tandai Hilang untuk pinjaman `ACTIVE`.
- Pembuatan denda `LOST` otomatis sebesar harga buku.
- Perubahan status pinjaman dan eksemplar, pencatatan petugas dan waktu.
- Penanganan reservasi yang terkait eksemplar.

**Ditunda**
- Pembatalan penandaan hilang (salah tandai).
- Penanganan buku yang ditemukan kembali setelah dinyatakan hilang.
- Penggantian buku fisik sebagai ganti denda.
- Denda tambahan (keterlambatan, kerusakan).

**Tidak dikerjakan**
- Pembayaran denda (F-13).
- Pelaporan kehilangan oleh anggota lewat aplikasi (anggota melapor langsung ke petugas).

## 6. Pengguna dan Hak Akses

Pengguna: petugas (`STAFF`) dan admin (`ADMIN`). Anggota hanya melapor ke petugas. Endpoint khusus petugas dan admin.

## 7. User Story

- **US-1** Sebagai petugas, saya ingin menandai pinjaman sebagai hilang dengan satu aksi yang aman, supaya buku itu keluar dari peredaran.
- **US-2** Sebagai petugas, saya ingin denda sebesar harga buku dibuat otomatis, supaya penggantian seragam dan tidak diperdebatkan.
- **US-3** Sebagai petugas, saya ingin dialog konfirmasi yang menampilkan anggota, buku, dan nominal, supaya tidak salah tandai.
- **US-4** Sebagai anggota yang kehilangan buku, saya ingin tahu jelas berapa yang harus saya bayar, supaya bisa menyelesaikannya.
- **US-5** Sebagai anggota yang mengantre judul itu, saya ingin antrean tetap berjalan, supaya giliran saya tidak rusak.
- **US-6** Sebagai pengelola, saya ingin tahu siapa yang menandai hilang dan kapan, supaya ada jejak.
- **US-7** Sebagai pengelola, saya ingin katalog tidak lagi menghitung eksemplar yang hilang, supaya ketersediaan akurat.

## 8. Kebutuhan Fungsional

| ID | Kebutuhan | Story |
|---|---|---|
| FR-1 | `POST /loans/:id/mark-lost` menandai pinjaman `ACTIVE` sebagai hilang; permintaan boleh membawa `note` opsional (maksimal 200 karakter) | US-1 |
| FR-2 | Dalam satu transaksi: pinjaman menjadi `LOST` dengan `lostAt` dan `lostById`; eksemplar menjadi `LOST`; denda `LOST` dibuat dengan nominal harga buku saat itu | US-1, US-2 |
| FR-3 | Pembaruan pinjaman bersyarat (`status = ACTIVE`); bila 0 baris berubah, respons 409 `LOAN_NOT_ACTIVE` | US-1 |
| FR-4 | Indeks unik `loanId` pada denda mencegah denda ganda; benturan diperlakukan sebagai penandaan ganda, bukan galat server | US-1 |
| FR-5 | Setelah ditandai, eksemplar tidak dapat dipinjam, tidak dihitung pada ketersediaan katalog, dan ditolak pada pengembalian dengan `COPY_MARKED_LOST` | US-7 |
| FR-6 | Bila eksemplar itu terkait reservasi `READY` (kasus tidak lazim), reservasi kembali ke `WAITING` dengan `copyId` dikosongkan, posisi antreannya tidak berubah, lalu antrean menunggu eksemplar lain | US-5 |
| FR-7 | Respons sukses memuat anggota, buku, kode eksemplar, nominal denda, dan jumlah total denda belum lunas anggota | US-4 |
| FR-8 | Dialog konfirmasi menampilkan nama dan NIM anggota, judul, kode eksemplar, tanggal pinjam, dan "Denda yang akan dibuat: Rp X (harga buku). Tindakan ini tidak dapat dibatalkan"; tombol Konfirmasi hanya aktif setelah petugas mencentang "Saya sudah memastikan pinjaman ini benar" | US-3 |
| FR-9 | Tombol Tandai Hilang muncul di daftar dan detail pinjaman `ACTIVE` pada `/admin/loans` (F-12) dan tidak muncul pada status lain | US-1 |
| FR-10 | Setelah sukses, halaman menampilkan pesan dan tautan ke denda anggota di `/admin/fines` | US-4 |
| FR-11 | Anggota yang dendanya belum lunas tidak dapat meminjam atau mereservasi (aturan F-04 dan F-08); sistem menjelaskan penyebabnya pada halaman Pinjaman Saya | US-4 |
| FR-12 | Penandaan dicatat dengan `lostById` dari token dan `lostAt` waktu server | US-6 |
| FR-13 | Hanya `STAFF` dan `ADMIN` yang dapat memanggil endpoint ini | US-6 |

## 9. Aturan Bisnis

| ID | Aturan |
|---|---|
| BR-1 | Hanya pinjaman `ACTIVE` yang dapat ditandai hilang |
| BR-2 | Denda `LOST` = harga buku (`Book.price`) pada saat ditandai; berubahnya harga sesudahnya tidak memengaruhi denda (BR-14 Business Process) |
| BR-3 | Denda keterlambatan tidak ditambahkan pada denda `LOST` |
| BR-4 | Status `LOST` pada eksemplar bersifat tetap pada versi ini; tidak ada jalur kembali |
| BR-5 | Eksemplar `LOST` tidak dihitung sebagai eksemplar beredar pada katalog dan pada syarat reservasi |
| BR-6 | Pinjaman `LOST` tidak dihitung sebagai pinjaman aktif dan tidak dihitung terlambat, sehingga kuota anggota terbuka kembali; yang menghalangi peminjaman adalah denda `LOST` yang belum lunas |
| BR-7 | Penandaan tidak dapat dibatalkan pada versi ini; salah tandai dikoreksi manual oleh admin pada basis data dan dicatat sebagai risiko |
| BR-8 | Satu pinjaman paling banyak memiliki satu denda |

**Contoh**

| Keadaan | Hasil |
|---|---|
| Rina meminjam buku harga Rp85.000, 3 hari terlambat, lalu melapor hilang | Pinjaman `LOST`; eksemplar `LOST`; denda `LOST` Rp85.000 (tanpa denda terlambat Rp3.000) |
| Harga buku kemudian diubah menjadi Rp95.000 | Denda Rina tetap Rp85.000 |
| Judul punya 3 eksemplar, 1 hilang | Katalog menghitung 2 eksemplar beredar |

## 10. Alur

```mermaid
flowchart TD
  A["Anggota melapor buku hilang ke petugas"] --> B["Petugas buka pinjaman di /admin/loans"]
  B --> C["Tekan Tandai Hilang"]
  C --> D["Dialog konfirmasi dengan nominal denda"]
  D --> E["POST /loans/:id/mark-lost"]
  E --> F{"Pinjaman masih ACTIVE?"}
  F -- tidak --> F1["409 LOAN_NOT_ACTIVE"]
  F -- ya --> G["Transaksi: pinjaman LOST, eksemplar LOST, denda LOST sebesar harga buku"]
  G --> H{"Eksemplar terkait reservasi READY?"}
  H -- ya --> I["Reservasi kembali WAITING, copyId dikosongkan"]
  H -- tidak --> J["Selesai"]
  I --> J
  J --> K["Anggota membayar denda ke petugas (F-13)"]
```

Proses lengkap per aktor ada di BPMN P-12.

## 11. Data dan API

Tabel: `Loan` (`status`, `lostAt`, `lostById`), `BookCopy` (`status`), `Fine` (`type = LOST`), `Reservation` (lihat PRD-004, PRD-005, PRD-008).

| Method | Path | Isi | Akses |
|---|---|---|---|
| POST | `/loans/:id/mark-lost` | Menandai pinjaman hilang | `STAFF`, `ADMIN` |

Permintaan: `{ "note": "Dilaporkan hilang di angkutan umum" }` (opsional).

Respons `200`:
```json
{
  "loan": { "id": "c9d0...", "status": "LOST", "lostAt": "2026-12-26T01:20:00.000Z" },
  "copy": { "code": "BK-000123", "status": "LOST" },
  "fine": { "id": "f9b2...", "type": "LOST", "amount": 85000, "paid": false },
  "member": { "name": "Rina Aulia", "nim": "2412005", "unpaidTotal": 85000 }
}
```
Galat: `400` (ID bukan UUID, catatan terlalu panjang), `404 LOAN_NOT_FOUND`, `409 LOAN_NOT_ACTIVE`, `403`.

**Langkah transaksi**
1. Ambil pinjaman beserta eksemplar dan judulnya.
2. Perbarui pinjaman dengan `updateMany` bersyarat `status = ACTIVE`; bila 0 baris berubah, batalkan dengan 409.
3. Perbarui eksemplar menjadi `LOST`.
4. Buat denda `LOST` dengan nominal `Book.price`.
5. Bila ada reservasi `READY` dengan `copyId` eksemplar itu, ubah menjadi `WAITING` dan kosongkan `copyId`, `readyAt`, dan `expiresAt`.
6. Selesaikan transaksi.

## 12. Tampilan

Di `/admin/loans` (F-12) dan detail pinjaman:
- Tombol **Tandai Hilang** (merah, hanya untuk pinjaman `ACTIVE`).
- Dialog konfirmasi: data anggota, judul, kode eksemplar, tanggal pinjam; kotak peringatan "Denda yang akan dibuat: Rp85.000 (harga buku). Tindakan ini tidak dapat dibatalkan."; kolom catatan opsional; kotak centang pernyataan; tombol Konfirmasi (nonaktif sebelum dicentang) dan Batal.
- Setelah sukses: pesan "Buku ditandai hilang. Denda Rp85.000 telah dibuat" dengan tautan "Buka denda anggota".
- Setelah ditandai, baris berubah menjadi status Hilang tanpa tombol.

Di `/my-loans` anggota: pinjaman muncul di Riwayat dengan status Hilang dan dendanya muncul di tab Denda.

## 13. Kasus Tidak Normal

| Kasus | Perilaku |
|---|---|
| Pinjaman sudah `RETURNED` atau `LOST` | 409 `LOAN_NOT_ACTIVE` |
| ID tidak ada | 404 |
| Dua petugas menandai bersamaan atau klik ganda | Satu berhasil; yang lain 409; satu denda |
| Penandaan bersamaan dengan pengembalian pinjaman yang sama | Hanya satu menang (pembaruan bersyarat); yang kalah mendapat 409 |
| Judul sudah tersembunyi | Denda tetap dibuat dengan harga judul tersebut |
| Harga buku tidak valid (nol) | Tidak mungkin: harga wajib 1.000 atau lebih pada F-10 |
| Reservasi `READY` pada eksemplar itu | Kembali `WAITING` (FR-6) |
| Anggota `INACTIVE` | Penandaan tetap diproses |
| Gagal di tengah transaksi | Tidak ada perubahan sebagian |
| Buku ditemukan kembali setelah ditandai hilang | Tidak ditangani pada versi ini; eksemplar tetap `LOST` |
| Anggota memanggil endpoint | 403 |
| Catatan lebih dari 200 karakter | 400 |

## 14. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan | Target |
|---|---|---|---|
| NFR-1 | Performa | `POST /loans/:id/mark-lost` | ≤ 600 ms p95 |
| NFR-2 | Integritas | Perubahan pinjaman, eksemplar, denda, dan reservasi | Satu transaksi |
| NFR-3 | Konkurensi | Penandaan bersamaan atau bersamaan dengan pengembalian | Tepat satu hasil; satu denda |
| NFR-4 | Keamanan | Hanya `STAFF` dan `ADMIN`; `lostById` dari token | Anggota mendapat 403 |
| NFR-5 | Akurasi uang | Nominal bilangan bulat rupiah dari `price` | Tanpa pecahan |
| NFR-6 | Pengaman klik | Dialog konfirmasi dengan kotak centang | Mencegah salah tandai |
| NFR-7 | Aksesibilitas | Dialog dapat dipakai dengan keyboard | Lolos pemeriksaan manual |
| NFR-8 | Pembatasan | 30 permintaan per menit per petugas | Kelebihan 429 |

## 15. Keamanan dan Privasi

| Ancaman | Penanganan |
|---|---|
| Petugas menandai hilang pinjaman yang tidak benar-benar hilang (penyalahgunaan) | Dicatat `lostById` dan `lostAt`; denda tercipta otomatis dan tidak bisa dihapus lewat antarmuka |
| Menghapus kewajiban dengan menandai pinjaman anggota lain | Konfirmasi dengan data lengkap; jejak tercatat |
| Penandaan ganda atau pertarungan dengan pengembalian | Pembaruan bersyarat dan indeks unik |
| Anggota menandai sendiri | Penjaga peran |

**Privasi:** data berisi nama, NIM, dan buku anggota; hanya terlihat petugas dan admin.

## 16. Pemantauan dan Logging

| Kejadian | Isi log |
|---|---|
| Buku ditandai hilang | ID pinjaman, ID eksemplar, ID petugas, nominal denda |
| Penolakan | ID pinjaman, kode alasan |

Diperhatikan: jumlah buku hilang per bulan (F-15) dan petugas dengan penandaan yang tidak wajar tinggi.

## 17. Strategi Pengujian dan Test Case

| Tingkat | Cakupan |
|---|---|
| Unit backend | Perhitungan denda dari harga, langkah transaksi, penanganan reservasi |
| Integrasi API | Penandaan, penolakan, dampak ke katalog dan peminjaman |
| Konkurensi | Penandaan bersamaan, penandaan bersamaan dengan pengembalian |
| Unit frontend | Dialog dan kotak centang |

| ID | Skenario | Hasil yang diharapkan | AC |
|---|---|---|---|
| TC-1 | Tandai hilang pinjaman `ACTIVE` | Pinjaman `LOST`; eksemplar `LOST`; denda `LOST` sebesar harga | AC-1, AC-2 |
| TC-2 | Pinjaman terlambat 3 hari lalu ditandai hilang | Denda hanya harga buku, tanpa denda terlambat | AC-3 |
| TC-3 | Ubah harga setelah ditandai | Denda lama tidak berubah | AC-2 |
| TC-4 | Periksa katalog setelah penandaan | Eksemplar tidak dihitung sebagai beredar | AC-4 |
| TC-5 | Coba pinjam dan kembalikan eksemplar `LOST` | Ditolak | AC-4 |
| TC-6 | Anggota setelah penandaan mencoba meminjam | Ditolak karena denda belum lunas; lunas lalu bisa | AC-5 |
| TC-7 | Tandai pinjaman `RETURNED` atau `LOST` | 409 `LOAN_NOT_ACTIVE` | AC-6 |
| TC-8 | Dua petugas menandai bersamaan | Satu berhasil; satu denda | AC-7 |
| TC-9 | Penandaan bersamaan dengan pengembalian | Satu menang; data konsisten | AC-7 |
| TC-10 | Eksemplar terkait reservasi `READY` | Reservasi kembali `WAITING`, posisi tetap, `copyId` kosong | AC-8 |
| TC-11 | Simulasi galat di tengah transaksi | Tidak ada perubahan sebagian | AC-9 |
| TC-12 | Dialog konfirmasi | Tombol nonaktif sebelum kotak dicentang; menampilkan data benar | AC-10 |
| TC-13 | Periksa `lostById` dan `lostAt` | Petugas dan waktu server terisi | AC-11 |
| TC-14 | Anggota memanggil endpoint | 403 | AC-12 |
| TC-15 | Catatan 201 karakter | 400 | AC-12 |
| TC-16 | Tombol hanya untuk `ACTIVE` | Tidak tampil pada status lain | AC-10 |
| TC-17 | Ukur waktu respons | ≤ 600 ms p95 | AC-13 |

## 18. Acceptance Criteria

| ID | Kriteria | Kebutuhan |
|---|---|---|
| AC-1 | Penandaan mengubah pinjaman dan eksemplar menjadi `LOST` | FR-2, G-1 |
| AC-2 | Denda `LOST` sebesar harga buku dan terkunci | FR-2, BR-2, G-2 |
| AC-3 | Denda keterlambatan tidak ditambahkan | BR-3 |
| AC-4 | Eksemplar `LOST` keluar dari ketersediaan dan tidak dapat dipinjam atau dikembalikan | FR-5, BR-5, G-1 |
| AC-5 | Anggota tidak dapat meminjam sampai denda lunas | FR-11, BR-6 |
| AC-6 | Hanya pinjaman `ACTIVE` yang dapat ditandai | BR-1, FR-3 |
| AC-7 | Penandaan ganda atau bersamaan menghasilkan satu denda | FR-3, FR-4, NFR-3, G-4 |
| AC-8 | Reservasi terkait kembali ke antrean dengan benar | FR-6, G-5 |
| AC-9 | Perubahan bersifat atomik | FR-2, NFR-2, G-3 |
| AC-10 | Dialog konfirmasi dan pengaman bekerja | FR-8, FR-9, NFR-6 |
| AC-11 | Petugas dan waktu tercatat | FR-12, G-6 |
| AC-12 | Hanya `STAFF` dan `ADMIN`; masukan tidak valid ditolak | FR-13, FR-1 |
| AC-13 | Waktu respons memenuhi target | NFR-1 |

## 19. Definition of Done

- [ ] Semua FR dan NFR terpenuhi, semua AC lolos.
- [ ] Test unit, integrasi, konkurensi, dan frontend lolos.
- [ ] Uji manual TC-1 sampai TC-17 dicatat hasilnya.
- [ ] Kolom `lostAt` dan `lostById` ada di migrasi.
- [ ] Endpoint terdokumentasi di Swagger.

## 20. Dependensi dan Asumsi

**Dependensi:** F-12 (tombol dan daftar pinjaman), F-13 (pelunasan denda), F-08 (status reservasi), F-10 (harga buku), F-05 (pengembalian ditolak untuk eksemplar `LOST`).

**Asumsi**
- Anggota melapor kehilangan langsung ke petugas.
- Harga buku di data mencerminkan nilai penggantian yang disepakati perpustakaan.
- Buku yang ditemukan kembali jarang terjadi dan ditangani manual oleh admin.

## 21. Risiko dan Rilis

| Risiko | Penanganan |
|---|---|
| Salah tandai pinjaman | Dialog konfirmasi dan kotak centang; pembatalan ditunda sehingga koreksi manual oleh admin pada basis data |
| Penyalahgunaan oleh petugas | Jejak `lostById` dan `lostAt` |
| Harga di data tidak realistis | Harga wajib dan dapat dikoreksi sebelum penandaan |
| Buku ditemukan setelah anggota membayar | Di luar scope; kebijakan pengembalian dana ditentukan di luar aplikasi |

**Rilis:** satu tahap bersama F-12 dan F-13.

## 22. Keputusan dan Pertanyaan Terbuka

| ID | Soal | Keputusan |
|---|---|---|
| K-1 | Nilai denda | Harga buku, tanpa denda keterlambatan |
| K-2 | Pembatalan penandaan | Ditunda; koreksi manual |
| K-3 | Buku ditemukan kembali | Ditunda |
| K-4 | Pengaman | Dialog dengan kotak centang |
| K-5 | Reservasi yang terkait | Kembali `WAITING` dengan posisi tetap |
| K-6 | Kuota anggota | Terbuka kembali; denda yang menghalangi |

Tidak ada pertanyaan terbuka.