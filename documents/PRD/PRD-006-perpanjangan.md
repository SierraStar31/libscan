# PRD-006 — Perpanjangan

## 1. Informasi Dokumen

| Item | Isi |
|---|---|
| ID | PRD-006 |
| Versi | 0.1 |
| Status | Draf, menunggu pemeriksaan |
| Tanggal | 2026-12-14 |
| Penanggung jawab | [isi nama penanggung jawab] |
| Fitur | F-06 Perpanjangan |
| Proses terkait | P-06 Perpanjangan (BPMN P-06) |
| Modul | Sirkulasi (`loans`) |
| Aplikasi | `perpustakaan-api`, `perpustakaan-web` |
| Fitur terkait | F-04 Peminjaman, F-07 Pinjaman saya, F-08 Reservasi, F-09 Pengingat kalender |

## 2. Ringkasan

Anggota yang belum selesai membaca dapat memperpanjang pinjaman dari HP tanpa datang ke perpustakaan. Perpanjangan boleh **satu kali**, hanya **sebelum jatuh tempo**, menambah **7 hari** dari jatuh tempo yang lama, dan **ditolak jika ada anggota lain yang sudah mengantre** (reservasi `WAITING`) untuk judul tersebut. Tombol Perpanjang di halaman Pinjaman Saya menampilkan alasan yang jelas bila tidak bisa dipakai.

## 3. Latar Belakang dan Masalah

- Tanpa perpanjangan, anggota harus mengembalikan lalu meminjam ulang hanya untuk menambah waktu baca, atau terkena denda.
- Perpanjangan tanpa batas membuat buku populer "dikuasai" satu orang sementara anggota lain menunggu.
- Anggota perlu tahu sebelum menekan tombol apakah perpanjangan mungkin, dan jika tidak, mengapa.
- Dua permintaan perpanjangan yang masuk bersamaan (klik ganda) tidak boleh menambah waktu dua kali.

## 4. Tujuan

| ID | Tujuan | Ukuran berhasil |
|---|---|---|
| G-1 | Memperpanjang tanpa ke perpustakaan | Anggota menyelesaikan perpanjangan ≤ 3 ketukan dari halaman Pinjaman Saya |
| G-2 | Batas perpanjangan ditegakkan | 0 pinjaman dengan `renewCount` lebih dari batas |
| G-3 | Antrean dihormati | 0 perpanjangan berhasil pada judul yang memiliki reservasi `WAITING` |
| G-4 | Tidak ada perpanjangan ganda | Klik ganda atau permintaan paralel menambah waktu paling banyak satu kali |
| G-5 | Alasan penolakan jelas | Tombol dinonaktifkan dengan teks alasan, dihitung server |

## 5. Scope

**Dikerjakan**
- Endpoint perpanjangan dan semua pemeriksaan syaratnya.
- Penentuan `canRenew` dan alasan penolakan pada daftar pinjaman anggota.
- Tombol Perpanjang beserta dialog konfirmasi dan tampilan jatuh tempo baru.
- Anjuran menambahkan ulang ke kalender setelah perpanjangan.

**Ditunda**
- Perpanjangan oleh petugas atas nama anggota.
- Perpanjangan lebih dari satu kali atau dengan jumlah hari berbeda per kategori anggota.

**Tidak dikerjakan**
- Perpanjangan pinjaman yang sudah terlambat.
- Perpanjangan otomatis.

## 6. Pengguna dan Hak Akses

Pengguna: semua peran yang login atas pinjamannya sendiri. Anggota hanya dapat memperpanjang pinjaman miliknya; permintaan untuk pinjaman milik orang lain dijawab 404 (bukan 403, agar keberadaan pinjaman tidak terbuka).

## 7. User Story

- **US-1** Sebagai anggota, saya ingin memperpanjang pinjaman dari HP, supaya tidak perlu ke perpustakaan hanya untuk menambah waktu.
- **US-2** Sebagai anggota, saya ingin tahu sebelum menekan tombol apakah perpanjangan bisa dilakukan, supaya tidak kecewa.
- **US-3** Sebagai anggota, saya ingin melihat jatuh tempo baru setelah memperpanjang, supaya tahu kapan harus mengembalikan.
- **US-4** Sebagai anggota yang mengantre buku, saya ingin peminjam sebelumnya tidak bisa memperpanjang buku yang saya tunggu, supaya giliran saya tidak tertunda.
- **US-5** Sebagai petugas, saya ingin perpanjangan dibatasi satu kali dan hanya sebelum jatuh tempo, supaya sirkulasi adil.
- **US-6** Sebagai anggota, saya ingin diingatkan memperbarui pengingat kalender setelah memperpanjang, supaya pengingat tidak salah tanggal.

## 8. Kebutuhan Fungsional

| ID | Kebutuhan | Story |
|---|---|---|
| FR-1 | `POST /loans/:id/renew` memperpanjang pinjaman milik pemanggil bila semua syarat terpenuhi | US-1 |
| FR-2 | Syarat: pinjaman milik pemanggil, status `ACTIVE`, belum lewat jatuh tempo, `renewCount` kurang dari batas, tidak ada reservasi `WAITING` untuk judul itu, akun `ACTIVE` | US-5 |
| FR-3 | Jatuh tempo baru = jatuh tempo lama + 7 hari (bukan dari hari perpanjangan); `renewCount` bertambah satu | US-3 |
| FR-4 | Pembaruan dilakukan dengan syarat di dalam pernyataan pembaruan (`renewCount` masih di bawah batas, `status` masih `ACTIVE`, `dueDate` belum lewat) agar klik ganda tidak menambah dua kali | US-5 |
| FR-5 | Respons sukses memuat jatuh tempo baru, jumlah perpanjangan, dan sisa kesempatan | US-3 |
| FR-6 | Daftar pinjaman anggota (F-07) memuat `canRenew` dan `renewBlockedReason` per pinjaman, dihitung server | US-2 |
| FR-7 | Tombol Perpanjang menampilkan dialog konfirmasi berisi jatuh tempo lama dan baru; tombol nonaktif disertai teks alasan | US-2 |
| FR-8 | Setelah sukses, halaman menampilkan pesan dan tombol "Perbarui pengingat kalender" (F-09) | US-6 |
| FR-9 | Penolakan memakai kode galat dan pesan Indonesia yang spesifik (daftar di bagian 11) | US-2 |
| FR-10 | Perpanjangan tidak mengubah `borrowedAt`, status eksemplar, atau denda | US-1 |

## 9. Aturan Bisnis

| ID | Aturan |
|---|---|
| BR-1 | Maksimal perpanjangan per pinjaman: `MAX_RENEWALS` (nilai awal 1) |
| BR-2 | Panjang perpanjangan: `RENEW_DAYS` (nilai awal 7) hari, ditambahkan pada jatuh tempo lama |
| BR-3 | Perpanjangan hanya sebelum atau tepat pada hari jatuh tempo (sampai 23.59.59 zona waktu kampus); setelahnya ditolak |
| BR-4 | Perpanjangan ditolak bila ada reservasi `WAITING` untuk judul yang sama (BR-13 Business Process). Reservasi `READY` milik orang lain tidak menghalangi karena eksemplar yang ditahan adalah eksemplar lain |
| BR-5 | Hanya pinjaman `ACTIVE` yang dapat diperpanjang |
| BR-6 | Perpanjangan tidak memeriksa denda atau pinjaman terlambat lain milik anggota (hanya aturan di atas) |
| BR-7 | Anggota hanya dapat memperpanjang pinjamannya sendiri |

**Contoh**

| Kondisi | Hasil |
|---|---|
| Jatuh tempo Senin 21 Des, perpanjang Jumat 18 Des | Jatuh tempo baru Senin 28 Des |
| Jatuh tempo Senin 21 Des, perpanjang Senin 21 Des pukul 20.00 | Diterima; jatuh tempo baru 28 Des |
| Jatuh tempo Senin 21 Des, perpanjang Selasa 22 Des | Ditolak: sudah lewat jatuh tempo |
| Sudah pernah diperpanjang | Ditolak: batas perpanjangan tercapai |
| Ada 1 reservasi `WAITING` untuk judul ini | Ditolak: ada anggota lain yang menunggu |

## 10. Alur

```mermaid
flowchart TD
  A["Anggota menekan Perpanjang di Pinjaman Saya"] --> B["Dialog konfirmasi"]
  B --> C["POST /loans/:id/renew"]
  C --> D{"Pinjaman milik pemanggil dan ACTIVE?"}
  D -- tidak --> D1["404 atau 409"]
  D -- ya --> E{"Belum lewat jatuh tempo?"}
  E -- tidak --> E1["409 sudah lewat jatuh tempo"]
  E -- ya --> F{"Masih ada kesempatan perpanjangan?"}
  F -- tidak --> F1["409 batas tercapai"]
  F -- ya --> G{"Ada reservasi WAITING untuk judul ini?"}
  G -- ya --> G1["409 ada antrean"]
  G -- tidak --> H["Tambah 7 hari, renewCount + 1"]
  H --> I["Tampilkan jatuh tempo baru dan ajakan perbarui kalender"]
```

Proses lengkap per aktor ada di BPMN P-06.

## 11. Data dan API

Tabel: `Loan` (`dueDate`, `renewCount`, `status`) dan `Reservation` (lihat PRD-004 dan PRD-008).

| Method | Path | Isi | Akses |
|---|---|---|---|
| POST | `/loans/:id/renew` | Memperpanjang pinjaman | Semua peran login (pinjaman sendiri) |

Respons `200`:
```json
{
  "loan": {
    "id": "c9d0...", "dueDate": "2026-12-28T15:59:59.000Z",
    "renewCount": 1, "renewalsLeft": 0
  }
}
```
Galat: `404 LOAN_NOT_FOUND` (tidak ada atau bukan milik pemanggil), `409` dengan `code`:

| Kode | Arti |
|---|---|
| `LOAN_NOT_ACTIVE` | Pinjaman sudah dikembalikan atau hilang |
| `LOAN_OVERDUE` | Sudah lewat jatuh tempo |
| `RENEWAL_LIMIT_REACHED` | Batas perpanjangan tercapai |
| `BOOK_HAS_WAITING_RESERVATIONS` | Ada reservasi menunggu |

Bagian pada `GET /loans/me` (F-07) yang ditambahkan fitur ini, per pinjaman:
```json
{ "canRenew": false, "renewBlockedReason": "BOOK_HAS_WAITING_RESERVATIONS" }
```
`renewBlockedReason`: `null`, `LOAN_OVERDUE`, `RENEWAL_LIMIT_REACHED`, `BOOK_HAS_WAITING_RESERVATIONS`.

**Konfigurasi:** `MAX_RENEWALS=1`, `RENEW_DAYS=7`.

**Pembaruan bersyarat (inti perlindungan klik ganda):** `updateMany` pada `Loan` dengan `where: { id, userId, status: ACTIVE, renewCount: { lt: MAX_RENEWALS }, dueDate: { gte: <awal hari ini zona kampus> } }`, lalu `data: { dueDate: <lama + 7 hari>, renewCount: { increment: 1 } }`. Jika jumlah baris yang berubah 0, server memeriksa kembali kondisi mana yang gagal untuk memilih kode galat yang tepat.

## 12. Tampilan

Di `/my-loans` (F-07), tiap pinjaman aktif memiliki:
- Tombol **Perpanjang**. Jika `canRenew` false, tombol nonaktif dan teks alasan di bawahnya, misalnya "Ada anggota lain yang menunggu buku ini", "Perpanjangan sudah dipakai", atau "Sudah lewat jatuh tempo, kembalikan ke petugas".
- Dialog konfirmasi: "Perpanjang *Basis Data Lanjut*? Jatuh tempo berubah dari 21 Des menjadi 28 Des." dengan tombol Perpanjang dan Batal.
- Setelah sukses: pesan sukses dan tautan "Perbarui pengingat kalender".

Keadaan: memproses (tombol nonaktif), sukses, gagal (pesan sesuai kode). Dapat dipakai di 360 px.

## 13. Kasus Tidak Normal

| Kasus | Perilaku |
|---|---|
| Pinjaman milik orang lain atau ID tidak ada | 404 `LOAN_NOT_FOUND` |
| ID bukan UUID | 400 |
| Pinjaman sudah `RETURNED` atau `LOST` | 409 `LOAN_NOT_ACTIVE` |
| Sudah lewat jatuh tempo (meski hanya beberapa menit) | 409 `LOAN_OVERDUE` |
| Sudah diperpanjang sekali | 409 `RENEWAL_LIMIT_REACHED` |
| Ada reservasi `WAITING` | 409 `BOOK_HAS_WAITING_RESERVATIONS` |
| Reservasi dibuat orang lain tepat saat perpanjangan diproses | Salah satu menang berdasarkan urutan transaksi; keduanya konsisten karena pemeriksaan dilakukan di dalam transaksi |
| Klik ganda | Satu perpanjangan; permintaan kedua 409 `RENEWAL_LIMIT_REACHED` |
| Akun dinonaktifkan | Ditolak oleh guard login |
| Anggota membuka daftar lama lalu menekan tombol yang sudah tidak valid | Server menolak dengan kode terbaru; daftar dimuat ulang |
| Jaringan putus setelah menekan | Pesan status tidak pasti; anggota memeriksa jatuh tempo di daftar |

## 14. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan | Target |
|---|---|---|---|
| NFR-1 | Performa | `POST /loans/:id/renew` | ≤ 500 ms p95 |
| NFR-2 | Konkurensi | Permintaan perpanjangan paralel pada pinjaman yang sama | Tepat satu perpanjangan |
| NFR-3 | Integritas | Perubahan jatuh tempo dan hitungan perpanjangan | Satu pernyataan atomik |
| NFR-4 | Keamanan | Kepemilikan pinjaman diperiksa dari token | Tanpa pengecualian |
| NFR-5 | Keandalan | Tidak ada pengiriman ulang otomatis | Mencegah perpanjangan ganda |
| NFR-6 | Aksesibilitas | Dialog dan tombol dapat dipakai dengan keyboard dan layar 360 px | Lolos pemeriksaan manual |
| NFR-7 | Pembatasan | 20 permintaan perpanjangan per menit per akun | Kelebihan 429 |

## 15. Keamanan dan Privasi

| Ancaman | Penanganan |
|---|---|
| Memperpanjang pinjaman orang lain | Filter `userId` dari token pada pembaruan; hasil 404 (BR-7) |
| Memperpanjang berulang lewat permintaan paralel | Pembaruan bersyarat (FR-4) |
| Menyiasati batas dengan memanipulasi tanggal | Tanggal dihitung di server; permintaan tidak membawa tanggal |
| Menebak ID pinjaman | UUID dan 404 seragam |

**Privasi:** tidak ada data pribadi baru. Daftar pinjaman hanya terlihat pemiliknya.

## 16. Pemantauan dan Logging

| Kejadian | Isi log |
|---|---|
| Perpanjangan berhasil | ID pinjaman, ID anggota, jatuh tempo baru |
| Perpanjangan ditolak | ID pinjaman, kode alasan |

Diperhatikan: proporsi penolakan `BOOK_HAS_WAITING_RESERVATIONS` (menunjukkan buku populer).

## 17. Strategi Pengujian dan Test Case

| Tingkat | Cakupan |
|---|---|
| Unit backend | Perhitungan jatuh tempo baru, batas hari jatuh tempo (23.59.59), pemilihan kode galat |
| Integrasi API | Semua jalur sukses dan penolakan, kepemilikan, antrean |
| Konkurensi | Dua permintaan bersamaan |
| Unit frontend | Teks alasan tombol, dialog |

| ID | Skenario | Hasil yang diharapkan | AC |
|---|---|---|---|
| TC-1 | Perpanjang pinjaman dua hari sebelum jatuh tempo | 200; jatuh tempo +7 hari dari yang lama; `renewCount` 1 | AC-1, AC-2 |
| TC-2 | Perpanjang pada hari jatuh tempo pukul 20.00 zona kampus | Diterima | AC-3 |
| TC-3 | Perpanjang sehari setelah jatuh tempo | 409 `LOAN_OVERDUE` | AC-3 |
| TC-4 | Perpanjang kedua kali | 409 `RENEWAL_LIMIT_REACHED` | AC-4 |
| TC-5 | Perpanjang saat ada reservasi `WAITING` | 409 `BOOK_HAS_WAITING_RESERVATIONS` | AC-5 |
| TC-6 | Perpanjang saat hanya ada reservasi `READY` pada eksemplar lain | Diterima | AC-5 |
| TC-7 | Perpanjang pinjaman `RETURNED` | 409 `LOAN_NOT_ACTIVE` | AC-6 |
| TC-8 | Perpanjang pinjaman milik anggota lain | 404 | AC-7 |
| TC-9 | Klik ganda | Satu perpanjangan | AC-8 |
| TC-10 | 10 permintaan paralel | `renewCount` akhir 1 | AC-8 |
| TC-11 | Cek `canRenew` dan alasan pada tiap keadaan | Sesuai tabel | AC-9 |
| TC-12 | Periksa `borrowedAt`, status eksemplar, denda setelah perpanjangan | Tidak berubah | AC-10 |
| TC-13 | Perpanjang lalu lihat halaman | Jatuh tempo baru dan ajakan perbarui kalender tampil | AC-11 |
| TC-14 | Ubah `MAX_RENEWALS` menjadi 2 | Perpanjangan kedua diterima | AC-4 |
| TC-15 | Ukur waktu respons | ≤ 500 ms p95 | AC-12 |

## 18. Acceptance Criteria

| ID | Kriteria | Kebutuhan |
|---|---|---|
| AC-1 | Perpanjangan sah menambah jatuh tempo 7 hari dari jatuh tempo lama | FR-1, FR-3, BR-2 |
| AC-2 | `renewCount` bertambah satu | FR-3 |
| AC-3 | Perpanjangan hanya diterima sampai akhir hari jatuh tempo | BR-3 |
| AC-4 | Batas perpanjangan ditegakkan dan dapat dikonfigurasi | BR-1, G-2 |
| AC-5 | Reservasi `WAITING` menghalangi perpanjangan; `READY` pada eksemplar lain tidak | BR-4, G-3 |
| AC-6 | Hanya pinjaman `ACTIVE` yang dapat diperpanjang | BR-5 |
| AC-7 | Pinjaman orang lain tidak dapat diperpanjang dan dijawab 404 | BR-7, NFR-4 |
| AC-8 | Permintaan ganda atau paralel menambah waktu satu kali | FR-4, NFR-2, G-4 |
| AC-9 | `canRenew` dan alasan benar pada daftar pinjaman | FR-6, G-5 |
| AC-10 | Perpanjangan tidak mengubah data lain | FR-10 |
| AC-11 | Setelah sukses tampil jatuh tempo baru dan ajakan memperbarui kalender | FR-5, FR-8 |
| AC-12 | Waktu respons memenuhi target | NFR-1 |

## 19. Definition of Done

- [ ] Semua FR dan NFR terpenuhi, semua AC lolos.
- [ ] Test unit, integrasi, konkurensi, dan frontend lolos.
- [ ] Uji manual TC-1 sampai TC-15 dicatat hasilnya.
- [ ] `canRenew` terpasang pada `GET /loans/me` (bersama PRD-007).
- [ ] Endpoint terdokumentasi di Swagger.

## 20. Dependensi dan Asumsi

**Dependensi:** F-04 (pinjaman), F-07 (tombol di daftar), F-08 (reservasi `WAITING`), F-09 (pengingat kalender).

**Asumsi**
- Satu perpanjangan 7 hari cukup untuk kebutuhan mahasiswa.
- Anggota menekan perpanjangan sebelum jatuh tempo; pengingat kalender dan label peringatan membantunya.

## 21. Risiko dan Rilis

| Risiko | Penanganan |
|---|---|
| Anggota mengira bisa memperpanjang saat sudah lewat jatuh tempo | Teks alasan yang jelas dan arahan kembalikan ke petugas |
| Reservasi dibuat sesaat setelah perpanjangan berhasil | Diterima; aturan hanya berlaku pada saat perpanjangan diproses |
| Pengingat kalender lama menyesatkan | Ajakan memperbarui setelah perpanjangan; batasan acara kalender statis |

**Rilis:** satu tahap bersama F-07 dan F-08.

## 22. Keputusan dan Pertanyaan Terbuka

| ID | Soal | Keputusan |
|---|---|---|
| K-1 | Perpanjangan dihitung dari | Jatuh tempo lama, bukan dari hari perpanjangan |
| K-2 | Batas | 1 kali, dapat dikonfigurasi |
| K-3 | Pinjaman milik orang lain | 404 |
| K-4 | Denda atau pinjaman terlambat lain menghalangi perpanjangan | Tidak |
| K-5 | Perpanjangan oleh petugas | Ditunda |

Tidak ada pertanyaan terbuka.