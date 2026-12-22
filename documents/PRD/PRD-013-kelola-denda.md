# PRD-013 — Kelola Denda

## 1. Informasi Dokumen

| Item | Isi |
|---|---|
| ID | PRD-013 |
| Versi | 0.1 |
| Status | Draf, menunggu pemeriksaan |
| Tanggal | 2026-12-14 |
| Penanggung jawab | [isi nama penanggung jawab] |
| Fitur | F-13 Kelola denda |
| Proses terkait | P-08 Pembayaran Denda (BPMN P-08) |
| Modul | Denda (`fines`) |
| Aplikasi | `perpustakaan-api`, `perpustakaan-web` |
| Fitur terkait | F-05 Pengembalian (membuat denda `LATE`), F-14 Buku hilang (membuat denda `LOST`), F-07 Pinjaman dan denda saya, F-04 Peminjaman (denda menghalangi) |

## 2. Ringkasan

Anggota membayar denda **tunai** langsung ke petugas. Petugas membuka daftar denda, mencari anggota berdasarkan NIM atau nama, memeriksa nominal dan alasannya, lalu menekan **Tandai Lunas**. Sistem mencatat waktu pelunasan dan petugas yang menerima pembayaran. Setelah semua denda dan pinjaman terlambat anggota beres, ia dapat meminjam lagi. Pelunasan harus penuh; tidak ada pembayaran sebagian dan tidak ada pembayaran online.

## 3. Latar Belakang dan Masalah

- Denda yang dicatat manual rawan hilang, salah nominal, atau diperselisihkan.
- Petugas perlu cepat menemukan denda seorang anggota saat anggota datang membayar.
- Klik yang salah pada anggota yang salah akan menghapus kewajiban orang lain; tombol pelunasan perlu pengaman.
- Pembayaran harus meninggalkan jejak: siapa menerima, kapan, berapa.
- Tombol yang diklik ganda tidak boleh mencatat pelunasan dua kali.

## 4. Tujuan

| ID | Tujuan | Ukuran berhasil |
|---|---|---|
| G-1 | Menemukan denda anggota cepat | Petugas menemukan denda anggota dari NIM dalam ≤ 10 detik |
| G-2 | Pelunasan tercatat akurat | 100% denda lunas memiliki `paidAt` dan `paidById` |
| G-3 | Tidak ada pelunasan ganda atau salah anggota | Klik ganda mencatat satu pelunasan; dialog konfirmasi menampilkan nama dan nominal |
| G-4 | Nominal tidak dapat diubah | 0 perubahan nominal denda lewat antarmuka |
| G-5 | Efek pelunasan langsung | Setelah lunas dan tidak ada kewajiban lain, anggota langsung dapat meminjam |
| G-6 | Hanya petugas | 0 pelunasan oleh anggota |

## 5. Scope

**Dikerjakan**
- Daftar denda dengan pencarian NIM atau nama, filter status dan jenis, dan paginasi.
- Ringkasan: total denda belum lunas dan jumlah anggota yang berdenda.
- Pelunasan denda penuh dengan dialog konfirmasi dan catatan opsional.
- Pencatatan petugas penerima dan waktu pelunasan.

**Ditunda**
- Pembatalan pelunasan yang salah (koreksi lewat admin).
- Keringanan atau penghapusan denda (waiver).
- Pembayaran sebagian atau cicilan.
- Bukti pembayaran yang dicetak atau diunduh.

**Tidak dikerjakan**
- Pembayaran online atau integrasi payment gateway.
- Pengubahan nominal denda.
- Pembuatan denda secara manual (denda hanya lahir dari F-05 dan F-14).

## 6. Pengguna dan Hak Akses

Pengguna: petugas (`STAFF`) dan admin (`ADMIN`). Anggota melihat dendanya sendiri lewat F-07 tetapi tidak dapat melunasinya di sistem.

## 7. User Story

- **US-1** Sebagai petugas, saya ingin mencari denda anggota dengan NIM atau nama, supaya cepat saat anggota datang membayar.
- **US-2** Sebagai petugas, saya ingin melihat rincian denda (jenis, nominal, judul, tanggal) sebelum menerima uang, supaya yang ditagih benar.
- **US-3** Sebagai petugas, saya ingin menandai denda lunas dengan satu aksi yang aman, supaya pencatatan cepat tetapi tidak salah sasaran.
- **US-4** Sebagai petugas, saya ingin melihat total denda belum lunas, supaya tahu gambaran piutang perpustakaan.
- **US-5** Sebagai anggota, saya ingin dapat meminjam lagi segera setelah denda lunas, supaya tidak menunggu proses lain.
- **US-6** Sebagai admin, saya ingin tahu siapa petugas yang menerima pembayaran, supaya ada akuntabilitas.
- **US-7** Sebagai anggota, saya ingin denda saya tidak bisa diubah sembarangan oleh petugas, supaya adil.

## 8. Kebutuhan Fungsional

| ID | Kebutuhan | Story |
|---|---|---|
| FR-1 | `GET /fines` mengembalikan daftar denda berpaginasi (awal 20, maksimal 100) dengan anggota (nama, NIM), jenis, nominal, judul buku, tanggal dibuat, status bayar, dan waktu serta petugas pelunasan bila ada | US-1, US-2 |
| FR-2 | Filter: `paid` (`true` atau `false`), `type` (`LATE` atau `LOST`), `q` (NIM awalan atau nama, tanpa peka huruf besar-kecil), `createdFrom` dan `createdTo` | US-1 |
| FR-3 | Urutan awal: belum lunas lebih dulu, kemudian terlama dibuat | US-1 |
| FR-4 | `GET /fines/summary` mengembalikan total nominal belum lunas, jumlah denda belum lunas, jumlah anggota yang berdenda, dan total yang dilunasi 7 hari terakhir | US-4 |
| FR-5 | `POST /fines/:id/pay` menandai denda lunas: `paid` true, `paidAt` sekarang, `paidById` petugas pemanggil, `note` opsional (maksimal 200 karakter) | US-3 |
| FR-6 | Pelunasan memakai pembaruan bersyarat (`paid = false`); bila 0 baris berubah, respons 409 `FINE_ALREADY_PAID` | US-3 |
| FR-7 | Dialog konfirmasi sebelum pelunasan menampilkan nama dan NIM anggota, jenis, judul, nominal, dan kalimat "Terima Rp X tunai dari <nama>?" | US-3 |
| FR-8 | Nominal denda tidak dapat diubah lewat API apa pun; tidak ada endpoint pengubah nominal | US-7 |
| FR-9 | Setelah pelunasan, `GET /loans/me/summary` dan pemeriksaan syarat meminjam (F-04) langsung mencerminkan perubahan (tanpa cache) | US-5 |
| FR-10 | Halaman `/admin/fines`: kartu ringkasan, kolom pencarian, tab Belum lunas, Lunas, Semua, tabel, dan tombol Tandai Lunas per baris yang belum lunas | US-1 |
| FR-11 | Setelah berhasil, baris berubah menjadi lunas dengan keterangan petugas dan waktu, dan ringkasan diperbarui | US-3 |
| FR-12 | Pada kartu anggota di pencarian, ditampilkan total denda belum lunas anggota tersebut untuk memudahkan penagihan beberapa denda sekaligus | US-2 |
| FR-13 | Tombol "Lunasi semua" untuk satu anggota: dialog menampilkan total, lalu `POST /fines/pay-all` untuk anggota tersebut melunasi semua denda belum lunasnya dalam satu transaksi | US-3 |
| FR-14 | Hanya `STAFF` dan `ADMIN` yang dapat memanggil endpoint ini | US-6 |

## 9. Aturan Bisnis

| ID | Aturan |
|---|---|
| BR-1 | Denda lahir hanya dari pengembalian terlambat (`LATE`, F-05) dan buku hilang (`LOST`, F-14); tidak ada pembuatan manual |
| BR-2 | Nominal denda terkunci saat dibuat dan tidak dapat diubah (BR-3 PRD-005, BR-12 PRD-010) |
| BR-3 | Pelunasan harus penuh; tidak ada pembayaran sebagian |
| BR-4 | Pembayaran dilakukan tunai ke petugas; sistem hanya mencatat |
| BR-5 | Denda yang sudah lunas tidak dapat dilunasi lagi dan tidak dapat dibatalkan pada versi ini |
| BR-6 | Denda belum lunas menghalangi peminjaman dan reservasi baru (BR-5 PRD-004, BR-7 PRD-008) |
| BR-7 | Satu pinjaman paling banyak memiliki satu denda (indeks unik `loanId`) |
| BR-8 | `paidById` selalu petugas atau admin pemanggil; tidak diterima dari permintaan |
| BR-9 | Catatan pelunasan opsional dan hanya berisi teks biasa |

**Contoh**

| Keadaan | Hasil |
|---|---|
| Rina punya denda Rp4.000 (`LATE`) dan Rp85.000 (`LOST`); membayar Rp4.000 | Hanya `LATE` dilunasi; total belum lunas Rp85.000; Rina tetap tidak bisa meminjam |
| Rina melunasi semuanya dan tidak punya pinjaman terlambat | Dapat meminjam lagi seketika |
| Denda sudah lunas ditekan lagi | 409 `FINE_ALREADY_PAID` |

## 10. Alur

```mermaid
flowchart TD
  A["Anggota datang membayar denda"] --> B["Petugas cari NIM atau nama di /admin/fines"]
  B --> C["Lihat rincian denda anggota"]
  C --> D["Petugas menerima uang tunai"]
  D --> E["Tekan Tandai Lunas"]
  E --> F["Dialog konfirmasi nama dan nominal"]
  F --> G["POST /fines/:id/pay"]
  G --> H{"Denda masih belum lunas?"}
  H -- tidak --> H1["409 sudah lunas"]
  H -- ya --> I["paid, paidAt, paidById tercatat"]
  I --> J["Ringkasan diperbarui; anggota boleh meminjam bila tidak ada kewajiban lain"]
```

Proses lengkap per aktor ada di BPMN P-08.

## 11. Data dan API

Tabel `Fine` (lihat PRD-005): `id`, `type`, `amount`, `paid`, `paidAt`, `paidById`, `note`, `loanId` (unik), `createdAt`; indeks `Fine(paid)` dan `Fine(createdAt)`.

| Method | Path | Isi | Akses |
|---|---|---|---|
| GET | `/fines` | Daftar denda | `STAFF`, `ADMIN` |
| GET | `/fines/summary` | Ringkasan | `STAFF`, `ADMIN` |
| POST | `/fines/:id/pay` | Melunasi satu denda | `STAFF`, `ADMIN` |
| POST | `/fines/pay-all` | Melunasi semua denda belum lunas satu anggota | `STAFF`, `ADMIN` |

**`GET /fines`** — parameter: `paid`, `type`, `q`, `createdFrom`, `createdTo`, `page`, `limit`. Item:
```json
{
  "id": "f3a1...", "type": "LATE", "amount": 4000, "paid": false,
  "createdAt": "2026-12-25T03:10:00.000Z",
  "member": { "id": "u1...", "name": "Rina Aulia", "nim": "2412005", "unpaidTotal": 89000 },
  "book": { "title": "Basis Data Lanjut" },
  "paidAt": null, "paidBy": null
}
```

**`GET /fines/summary`**
```json
{ "unpaidTotal": 215000, "unpaidCount": 14, "membersWithUnpaid": 11, "paidLast7DaysTotal": 96000 }
```

**`POST /fines/:id/pay`** — permintaan `{ "note": "Dibayar tunai" }` (opsional), respons `200`:
```json
{ "fine": { "id": "f3a1...", "paid": true, "paidAt": "2026-12-26T01:05:00.000Z",
            "paidBy": { "name": "Pak Budi" }, "amount": 4000 },
  "member": { "unpaidTotal": 85000, "canBorrow": false } }
```
`canBorrow` memberi tahu petugas apakah anggota sudah memenuhi syarat meminjam (tidak ada denda belum lunas dan tidak ada pinjaman terlambat).

**`POST /fines/pay-all`** — permintaan `{ "userId": "u1...", "expectedTotal": 89000 }`; server memeriksa total sebenarnya sama dengan `expectedTotal` (agar petugas tidak melunasi nominal berbeda dari yang ia lihat) dan melunasi semuanya dalam satu transaksi. Respons `200` `{ "paidCount": 2, "paidTotal": 89000 }`. Galat `409 TOTAL_CHANGED` bila total sudah berbeda.

Galat umum: `400`, `404 FINE_NOT_FOUND`, `409 FINE_ALREADY_PAID`, `409 TOTAL_CHANGED`, `403`.

## 12. Tampilan

**`/admin/fines`**
- Kartu ringkasan: Total belum lunas, Jumlah denda, Anggota berdenda, Dilunasi 7 hari terakhir.
- Pencarian "Cari NIM atau nama" dengan hasil yang menampilkan total denda belum lunas anggota tersebut.
- Tab Belum lunas (awal), Lunas, Semua; filter jenis.
- Tabel: anggota (nama dan NIM), jenis, judul, nominal, tanggal dibuat, status; baris belum lunas punya tombol **Tandai Lunas**; baris lunas menampilkan "Lunas <tanggal>, diterima <petugas>".
- Dialog konfirmasi: "Terima Rp4.000 tunai dari Rina Aulia (2412005) untuk denda keterlambatan *Basis Data Lanjut*?" dengan kolom catatan opsional dan tombol Terima dan Batal.
- Setelah sukses: pesan "Lunas. Anggota ini sekarang dapat meminjam" atau "Masih ada kewajiban lain: ...", sesuai `canBorrow`.

Keadaan: memuat, kosong ("Tidak ada denda"), gagal. Dapat dipakai di HP dan laptop petugas.

## 13. Kasus Tidak Normal

| Kasus | Perilaku |
|---|---|
| Denda sudah lunas | 409 `FINE_ALREADY_PAID` |
| Klik ganda atau dua petugas menekan bersamaan | Satu berhasil, yang lain 409; satu catatan pelunasan |
| ID tidak ada | 404 |
| Catatan lebih dari 200 karakter | 400 |
| Anggota yang dendanya dilunasi sudah `INACTIVE` | Pelunasan tetap diproses |
| Total anggota berubah antara dialog dan klik "Lunasi semua" | 409 `TOTAL_CHANGED`; dialog diperbarui |
| Anggota tanpa denda | Pencarian menampilkan "Tidak ada denda" |
| Pelunasan salah orang | Tidak dapat dibatalkan pada versi ini; koreksi lewat admin di basis data dan dicatat sebagai risiko |
| Denda dari judul yang sudah tersembunyi | Tetap tampil dengan judulnya |
| Petugas mencoba mengubah nominal | Tidak tersedia di antarmuka maupun API |
| Anggota memanggil endpoint | 403 |
| Setelah lunas, anggota masih punya pinjaman terlambat | `canBorrow` false dengan penjelasan |

## 14. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan | Target |
|---|---|---|---|
| NFR-1 | Performa | `GET /fines` | ≤ 500 ms p95 |
| NFR-2 | Performa | `POST /fines/:id/pay` | ≤ 400 ms p95 |
| NFR-3 | Konkurensi | Pelunasan bersamaan atas denda yang sama | Tepat satu berhasil |
| NFR-4 | Integritas | Pelunasan massal | Satu transaksi; semua atau tidak sama sekali |
| NFR-5 | Keamanan | Hanya `STAFF` dan `ADMIN`; `paidById` dari token | Anggota mendapat 403 |
| NFR-6 | Akurasi uang | Nominal bilangan bulat rupiah; total dihitung di server | Tanpa pecahan atau pembulatan |
| NFR-7 | Pengaman klik | Dialog konfirmasi dan tombol nonaktif selama permintaan | Mencegah klik ganda |
| NFR-8 | Aksesibilitas | Tabel dan dialog dapat dipakai dengan keyboard dan layar 360 px | Lolos pemeriksaan manual |

## 15. Keamanan dan Privasi

| Ancaman | Penanganan |
|---|---|
| Petugas menghapus denda sendiri atau teman tanpa jejak | Setiap pelunasan mencatat `paidById` dan `paidAt`; nominal tidak dapat diubah; keringanan ditunda |
| Melunasi denda yang salah akibat salah klik | Dialog konfirmasi dengan nama dan nominal (FR-7) |
| Pelunasan ganda | Pembaruan bersyarat (FR-6) |
| Manipulasi lewat permintaan `pay-all` | Server menghitung ulang total dan memeriksa `expectedTotal` |
| Anggota melunasi sendiri | Penjaga peran (NFR-5) |

**Privasi:** daftar memuat nama, NIM, dan utang denda anggota; hanya terlihat oleh petugas dan admin dan tidak ditulis ke log.

## 16. Pemantauan dan Logging

| Kejadian | Isi log |
|---|---|
| Denda dilunasi | ID denda, ID petugas, nominal |
| Pelunasan massal | ID anggota, jumlah denda, total |
| Pelunasan ditolak | ID denda, kode alasan |

Diperhatikan: total denda belum lunas dari waktu ke waktu (lewat F-15) dan penolakan `FINE_ALREADY_PAID` yang berulang.

## 17. Strategi Pengujian dan Test Case

| Tingkat | Cakupan |
|---|---|
| Unit backend | Pembaruan bersyarat, perhitungan total anggota, `canBorrow` |
| Integrasi API | Daftar, filter, pelunasan, pelunasan massal, peran |
| Konkurensi | Dua petugas melunasi denda yang sama |
| Unit frontend | Dialog konfirmasi, tab, pembaruan baris |

| ID | Skenario | Hasil yang diharapkan | AC |
|---|---|---|---|
| TC-1 | Buka daftar | Denda belum lunas lebih dulu, urut terlama | AC-1 |
| TC-2 | Cari NIM (awalan) dan nama | Denda anggota yang cocok | AC-2 |
| TC-3 | Filter jenis dan tanggal | Sesuai | AC-2 |
| TC-4 | Ringkasan | Angka sesuai data | AC-3 |
| TC-5 | Lunasi denda | `paid`, `paidAt`, `paidById` terisi | AC-4 |
| TC-6 | Lunasi denda yang sama dua kali (berurutan dan bersamaan) | Yang kedua 409; satu catatan | AC-5 |
| TC-7 | Dialog konfirmasi | Menampilkan nama, NIM, nominal, judul | AC-6 |
| TC-8 | Cari endpoint pengubah nominal | Tidak ada | AC-7 |
| TC-9 | Lunasi satu-satunya kewajiban anggota lalu coba pinjam | Peminjaman diterima | AC-8 |
| TC-10 | Lunasi denda sementara masih ada pinjaman terlambat | `canBorrow` false dengan penjelasan | AC-8 |
| TC-11 | Anggota dengan dua denda: lunasi satu | Total belum lunas berkurang sebesar nominal itu | AC-9 |
| TC-12 | "Lunasi semua" dengan total benar | Semua lunas dalam satu transaksi | AC-10 |
| TC-13 | "Lunasi semua" setelah denda baru muncul | 409 `TOTAL_CHANGED`; tidak ada yang berubah | AC-10 |
| TC-14 | Simulasi galat di tengah pelunasan massal | Tidak ada yang berubah | AC-10 |
| TC-15 | Catatan 201 karakter | 400 | AC-11 |
| TC-16 | Anggota memanggil endpoint | 403 | AC-12 |
| TC-17 | Kirim `paidById` palsu | Diabaikan; petugas dari token | AC-4 |
| TC-18 | Ukur waktu respons | Memenuhi NFR-1 dan NFR-2 | AC-13 |
| TC-19 | Dua petugas melunasi bersamaan | Tepat satu berhasil | AC-5 |

## 18. Acceptance Criteria

| ID | Kriteria | Kebutuhan |
|---|---|---|
| AC-1 | Daftar denda terurut dengan belum lunas lebih dulu | FR-1, FR-3 |
| AC-2 | Pencarian dan filter bekerja | FR-2, G-1 |
| AC-3 | Ringkasan sesuai data | FR-4 |
| AC-4 | Pelunasan mencatat waktu dan petugas dari token | FR-5, BR-8, G-2 |
| AC-5 | Pelunasan ganda atau bersamaan hanya tercatat sekali | FR-6, NFR-3, G-3 |
| AC-6 | Dialog konfirmasi menampilkan data yang benar | FR-7 |
| AC-7 | Nominal tidak dapat diubah | FR-8, BR-2, G-4 |
| AC-8 | Pelunasan langsung memengaruhi kelayakan meminjam | FR-9, BR-6, G-5 |
| AC-9 | Total belum lunas per anggota benar | FR-12 |
| AC-10 | Pelunasan massal memeriksa total dan bersifat atomik | FR-13, NFR-4 |
| AC-11 | Catatan melebihi batas ditolak | BR-9 |
| AC-12 | Hanya `STAFF` dan `ADMIN` | FR-14, G-6 |
| AC-13 | Waktu respons memenuhi target | NFR-1, NFR-2 |

## 19. Definition of Done

- [ ] Semua FR dan NFR terpenuhi, semua AC lolos.
- [ ] Test unit, integrasi, konkurensi, dan frontend lolos.
- [ ] Uji manual TC-1 sampai TC-19 dicatat hasilnya.
- [ ] Pemeriksaan syarat meminjam (PRD-004) membaca denda tanpa cache.
- [ ] Endpoint terdokumentasi di Swagger.

## 20. Dependensi dan Asumsi

**Dependensi:** F-05 dan F-14 (membuat denda), F-04 dan F-08 (memeriksa denda belum lunas), F-07 (anggota melihat denda), F-02 (peran).

**Asumsi**
- Pembayaran selalu tunai di meja petugas.
- Petugas jujur dan teliti; sistem hanya menyediakan jejak dan pengaman klik.
- Nominal denda tidak dinegosiasikan; keringanan ditangani di luar sistem pada versi ini.

## 21. Risiko dan Rilis

| Risiko | Penanganan |
|---|---|
| Salah melunasi anggota yang salah | Dialog konfirmasi; belum ada pembatalan, sehingga dicatat sebagai risiko dengan koreksi manual oleh admin |
| Uang tidak sama dengan catatan sistem | Setiap pelunasan punya `paidById` dan `paidAt` untuk rekonsiliasi |
| Anggota meminta keringanan | Di luar scope; dicatat sebagai pengembangan lanjutan |
| Denda menumpuk membuat anggota berhenti memakai perpustakaan | Pertanyaan kebijakan di luar scope aplikasi |

**Rilis:** satu tahap bersama F-05 dan F-14.

## 22. Keputusan dan Pertanyaan Terbuka

| ID | Soal | Keputusan |
|---|---|---|
| K-1 | Pembayaran sebagian | Tidak; pelunasan penuh |
| K-2 | Pembatalan pelunasan | Ditunda |
| K-3 | Keringanan denda | Ditunda |
| K-4 | Pelunasan massal per anggota | Ada, dengan pemeriksaan `expectedTotal` |
| K-5 | Bukti pembayaran | Ditunda |
| K-6 | Pencatatan penerima | Petugas dari token |

Tidak ada pertanyaan terbuka.