# PRD-009 — Pengingat ke Kalender

## 1. Informasi Dokumen

| Item | Isi |
|---|---|
| ID | PRD-009 |
| Versi | 0.1 |
| Status | Draf, menunggu pemeriksaan |
| Tanggal | 2026-12-14 |
| Penanggung jawab | [isi nama penanggung jawab] |
| Fitur | F-09 Pengingat ke kalender |
| Proses terkait | P-09 Pengingat Jatuh Tempo (BPMN P-09) |
| Modul | Sirkulasi (`loans`, bagian kalender) |
| Aplikasi | `perpustakaan-api`, `perpustakaan-web` |
| Fitur terkait | F-04 Peminjaman, F-06 Perpanjangan, F-07 Pinjaman saya |

## 2. Ringkasan

Anggota dapat menambahkan jatuh tempo sebuah pinjaman ke aplikasi kalender di HP-nya dengan satu ketukan. Sistem membuat file kalender standar (`.ics`) berisi judul buku, tanggal jatuh tempo, dan alarm pengingat; HP menawarkan untuk menyimpannya ke Apple Calendar, Google Calendar, atau aplikasi kalender lain. Sebagai pelengkap, tersedia juga tombol yang membuka Google Kalender dengan acara yang sudah terisi. Fitur ini tidak mengirim pesan apa pun dari server; pengingat berjalan di perangkat anggota.

## 3. Latar Belakang dan Masalah

- Anggota sering lupa tanggal jatuh tempo sehingga terkena denda.
- Aplikasi tidak mengirim notifikasi luar (email, WhatsApp), sehingga perlu cara pengingat yang bekerja di luar aplikasi tanpa biaya dan tanpa server tambahan.
- Aplikasi kalender di HP sudah dipakai sehari-hari dan mendukung format `.ics` secara bawaan di iPhone dan Android.
- Pinjaman yang diperpanjang mengubah tanggal jatuh tempo, sehingga acara lama di kalender menjadi salah.

## 4. Tujuan

| ID | Tujuan | Ukuran berhasil |
|---|---|---|
| G-1 | Pengingat dalam satu ketukan | Anggota menambahkan acara ke kalender dalam ≤ 3 ketukan dari Pinjaman Saya |
| G-2 | Format kompatibel | File `.ics` lolos pemeriksaan parser standar dan terbuka di iPhone dan Android |
| G-3 | Tanggal benar | Acara jatuh pada tanggal jatuh tempo menurut zona waktu kampus |
| G-4 | Pembaruan setelah perpanjangan | Menambahkan ulang setelah perpanjangan memperbarui acara yang sama pada kalender yang mendukung pembaruan |
| G-5 | Tanpa biaya dan tanpa server tambahan | 0 layanan baru; 0 pesan keluar |
| G-6 | Hanya milik sendiri | Anggota tidak dapat mengunduh pengingat pinjaman orang lain |

## 5. Scope

**Dikerjakan**
- Endpoint pembuat file `.ics` untuk pinjaman aktif milik sendiri.
- Tombol "Tambah ke Kalender" dengan dua pilihan: unduh `.ics` dan Google Kalender.
- Ajakan memperbarui pengingat setelah perpanjangan.

**Ditunda**
- Feed kalender langganan yang berubah otomatis.
- Menghapus acara dari kalender saat buku dikembalikan (tidak mungkin dengan file statis).
- Beberapa alarm yang dapat dipilih anggota.

**Tidak dikerjakan**
- Notifikasi email, WhatsApp, atau push.
- Integrasi API Google Calendar atau OAuth.

## 6. Pengguna dan Hak Akses

Pengguna: semua peran yang login atas pinjamannya sendiri. Pinjaman orang lain dijawab 404.

## 7. User Story

- **US-1** Sebagai anggota, saya ingin menambahkan jatuh tempo ke kalender HP, supaya diingatkan tanpa membuka aplikasi perpustakaan.
- **US-2** Sebagai anggota iPhone, saya ingin file kalender langsung membuka dialog tambah ke Apple Calendar, supaya mudah.
- **US-3** Sebagai anggota Android, saya ingin bisa membuka Google Kalender dengan acara yang sudah terisi, supaya tidak mengetik.
- **US-4** Sebagai anggota yang memperpanjang pinjaman, saya ingin memperbarui pengingat, supaya tanggalnya benar.
- **US-5** Sebagai anggota, saya ingin acara berisi judul buku dan petunjuk singkat, supaya jelas buku apa yang harus dikembalikan.
- **US-6** Sebagai pengelola, saya ingin fitur ini tidak membocorkan data pinjaman orang lain, supaya privasi terjaga.

## 8. Kebutuhan Fungsional

| ID | Kebutuhan | Story |
|---|---|---|
| FR-1 | `GET /loans/:id/calendar` mengembalikan file `.ics` untuk pinjaman `ACTIVE` milik pemanggil | US-1 |
| FR-2 | Isi `.ics` mengikuti RFC 5545: `BEGIN:VCALENDAR`, `VERSION:2.0`, `PRODID`, satu `VEVENT` berisi `UID`, `SEQUENCE`, `DTSTAMP`, `DTSTART`, `DTEND`, `SUMMARY`, `DESCRIPTION`, dan satu `VALARM` | US-1, US-2 |
| FR-3 | Acara berlangsung pada tanggal jatuh tempo pukul 09.00 sampai 10.00 sebagai waktu lokal perangkat ("floating time", tanpa zona waktu), tanggal diambil dari jatuh tempo menurut zona waktu kampus | US-1 |
| FR-4 | `UID` tetap untuk satu pinjaman (`loan-<id>@perpustakaan-qr`); `SEQUENCE` sama dengan `renewCount` sehingga kalender memperlakukan unduhan setelah perpanjangan sebagai pembaruan | US-4 |
| FR-5 | Alarm: pemicu `-P1D` (1 hari sebelum acara) dengan tindakan `DISPLAY` dan teks pengingat | US-1 |
| FR-6 | `SUMMARY`: "Kembalikan buku: <judul>"; `DESCRIPTION`: kode eksemplar, tanggal jatuh tempo, dan "Denda berlaku bila terlambat. Kembalikan ke petugas perpustakaan." | US-5 |
| FR-7 | Teks yang dimasukkan ke `.ics` di-escape sesuai RFC 5545 (koma, titik koma, garis miring terbalik, baris baru), baris dilipat pada 75 oktet, pemisah baris `CRLF` | US-1 |
| FR-8 | Respons memakai `Content-Type: text/calendar; charset=utf-8` dan `Content-Disposition: attachment; filename="jatuh-tempo-<kode>.ics"` | US-2 |
| FR-9 | Pinjaman yang bukan `ACTIVE` ditolak 409; pinjaman bukan milik pemanggil 404 | US-6 |
| FR-10 | Tombol "Tambah ke Kalender" di Pinjaman Saya membuka menu: "Unduh file kalender (.ics)" dan "Buka di Google Kalender" | US-1, US-3 |
| FR-11 | Pilihan Google Kalender membuka tautan templat `https://calendar.google.com/calendar/render?action=TEMPLATE&text=...&dates=...&details=...&ctz=...` di tab baru, dengan semua nilai di-encode | US-3 |
| FR-12 | Unduhan berjalan lewat route Next.js `/api/...` (sama dengan panggilan API lain) sehingga tautan biasa dapat dipakai dan cookie sesi mengurus otorisasi | US-2 |
| FR-13 | Setelah perpanjangan berhasil, halaman menampilkan "Perbarui pengingat kalender" yang membuka menu yang sama | US-4 |
| FR-14 | Panduan singkat di menu: "Jika kamu sudah menambahkan sebelumnya, menambahkan lagi akan memperbarui acara pada kebanyakan aplikasi kalender" | US-4 |

## 9. Aturan Bisnis

| ID | Aturan |
|---|---|
| BR-1 | Pengingat hanya untuk pinjaman `ACTIVE` |
| BR-2 | Hanya pemilik pinjaman yang dapat membuat pengingatnya |
| BR-3 | Pengingat tidak dikirim dari server; seluruh alarm berjalan di perangkat anggota |
| BR-4 | Acara pada pukul 09.00 waktu lokal perangkat di tanggal jatuh tempo; alarm 1 hari sebelumnya |
| BR-5 | File bersifat statis: tidak berubah otomatis saat pinjaman diperpanjang atau dikembalikan; anggota perlu menambah ulang setelah perpanjangan, dan menghapus acara sendiri setelah mengembalikan |
| BR-6 | Perilaku alarm bergantung pada aplikasi kalender; sebagian aplikasi (misalnya Google Calendar) mengabaikan alarm di dalam file dan memakai pengaturan notifikasi bawaannya |
| BR-7 | Isi file tidak memuat data pribadi anggota (tanpa nama, NIM, atau email) |
| BR-8 | Tidak ada penyimpanan di database; file dibuat saat diminta |

**Contoh isi `.ics`** (pinjaman buku "Basis Data, Lanjut" jatuh tempo 21 Des 2026, `renewCount` 0)

```
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Perpustakaan QR//ID
CALSCALE:GREGORIAN
BEGIN:VEVENT
UID:loan-c9d0a1b2@perpustakaan-qr
SEQUENCE:0
DTSTAMP:20261214T021500Z
DTSTART:20261221T090000
DTEND:20261221T100000
SUMMARY:Kembalikan buku: Basis Data\, Lanjut
DESCRIPTION:Kode eksemplar BK-000123. Jatuh tempo 21 Desember 2026. Denda
  berlaku bila terlambat. Kembalikan ke petugas perpustakaan.
BEGIN:VALARM
ACTION:DISPLAY
DESCRIPTION:Besok jatuh tempo pengembalian buku
TRIGGER:-P1D
END:VALARM
END:VEVENT
END:VCALENDAR
```

Perhatikan koma pada judul yang di-escape menjadi `\,` dan baris `DESCRIPTION` yang dilipat (baris lanjutan diawali spasi).

## 10. Alur

```mermaid
flowchart TD
  A["Anggota di /my-loans menekan Tambah ke Kalender"] --> B{"Pilihan"}
  B -- "Unduh .ics" --> C["GET /api/loans/:id/calendar"]
  C --> D{"Pinjaman milik pemanggil dan ACTIVE?"}
  D -- tidak --> D1["404 atau 409"]
  D -- ya --> E["Server menyusun file .ics"]
  E --> F["Browser mengunduh; HP menawarkan simpan ke kalender"]
  B -- "Google Kalender" --> G["Buka tautan templat di tab baru"]
  G --> H["Google Kalender menampilkan acara terisi; anggota menyimpan"]
  F --> I["Alarm berbunyi sesuai kalender perangkat"]
  H --> I
```

Proses lengkap per aktor ada di BPMN P-09.

**Tautan Google Kalender (contoh)**
`https://calendar.google.com/calendar/render?action=TEMPLATE&text=Kembalikan%20buku%3A%20Basis%20Data%20Lanjut&dates=20261221T090000/20261221T100000&details=Kode%20eksemplar%20BK-000123.%20Denda%20berlaku%20bila%20terlambat.&ctz=Asia%2FMakassar`

## 11. Data dan API

Tidak ada tabel baru; membaca `Loan`, `BookCopy`, `Book`.

| Method | Path | Isi | Akses |
|---|---|---|---|
| GET | `/loans/:id/calendar` | Berkas `.ics` untuk pinjaman aktif sendiri | Semua peran login (milik sendiri) |

Respons `200`: isi `.ics` dengan header pada FR-8. Galat: `400` (ID bukan UUID), `404 LOAN_NOT_FOUND`, `409 LOAN_NOT_ACTIVE`.

Route Next.js: `GET /api/loans/[id]/calendar` meneruskan permintaan ke API dengan header `Authorization` dari cookie dan menyalurkan respons beserta header unduhan.

**Penyusunan tanggal:** tanggal acara diambil dari `dueDate` yang dikonversi ke zona `APP_TIMEZONE`, lalu ditulis sebagai tanggal kalender (`YYYYMMDD`) dengan jam tetap 09.00 sampai 10.00. Tidak memakai `Z` agar kalender memakai zona waktu perangkat.

**Konfigurasi:** `APP_TIMEZONE=Asia/Makassar`.

**Pustaka:** disarankan membuat string sendiri dengan fungsi pelipat baris dan pelolos karakter yang diuji; alternatif `ical-generator`.

## 12. Tampilan

Di `/my-loans` pada setiap pinjaman aktif:
- Tombol **Tambah ke Kalender** yang membuka menu kecil dengan dua pilihan: "Unduh file kalender (.ics)" dan "Buka di Google Kalender".
- Teks bantuan di menu: "Pengingat berbunyi 1 hari sebelum jatuh tempo. Jika buku diperpanjang, tambahkan lagi untuk memperbarui."
- Setelah perpanjangan: pesan sukses dengan tautan "Perbarui pengingat kalender".

Keadaan: memproses unduhan, gagal (pesan dan tombol coba lagi), pinjaman tidak lagi aktif (tombol tidak tampil). Tombol dapat dipakai dengan keyboard dan pada layar 360 px.

## 13. Kasus Tidak Normal

| Kasus | Perilaku |
|---|---|
| Pinjaman milik orang lain atau tidak ada | 404 `LOAN_NOT_FOUND` |
| Pinjaman sudah `RETURNED` atau `LOST` | 409 `LOAN_NOT_ACTIVE`; tombol tidak tampil di daftar |
| ID bukan UUID | 400 |
| Judul berisi koma, titik koma, garis miring terbalik, atau baris baru | Di-escape; file tetap valid |
| Judul sangat panjang | Baris dilipat pada 75 oktet; `SUMMARY` dipotong pada 120 karakter |
| Judul berisi huruf non-Latin atau emoji | Disimpan sebagai UTF-8; lipat baris dilakukan pada batas karakter, bukan di tengah byte |
| Jatuh tempo hari ini dan pukul 09.00 sudah lewat | File tetap dibuat; kalender menampilkan acara hari ini |
| iPhone membuka file lewat Safari | Dialog tambah ke kalender muncul |
| Android tanpa aplikasi kalender yang menangani `.ics` | Pengguna memakai pilihan Google Kalender |
| Perpanjangan terjadi setelah acara ditambahkan | Acara lama tetap; menambah ulang memperbarui (UID sama, SEQUENCE naik) pada kalender yang mendukung; sebagian kalender membuat duplikat |
| Pinjaman dikembalikan | Acara tetap di kalender sampai dihapus anggota (BR-5) |
| Aplikasi kalender mengabaikan alarm | Pengingat tetap muncul sesuai notifikasi bawaan kalender (BR-6) |
| Unduhan gagal karena jaringan | Pesan gagal dan tombol coba lagi |

## 14. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan | Target |
|---|---|---|---|
| NFR-1 | Performa | `GET /loans/:id/calendar` | ≤ 200 ms p95 |
| NFR-2 | Kompatibilitas | File terbuka di Apple Calendar (iOS dan macOS), Google Calendar, dan Outlook | Diuji pada minimal iPhone dan Android |
| NFR-3 | Kepatuhan format | File lolos parser iCalendar | 0 galat parse pada kasus uji |
| NFR-4 | Keamanan | Hanya pemilik pinjaman; tanpa data pribadi di dalam file | Terverifikasi uji |
| NFR-5 | Infrastruktur | Tanpa tabel, layanan, atau pesan keluar baru | 0 |
| NFR-6 | Aksesibilitas | Menu dapat dipakai dengan keyboard dan layar 360 px | Lolos pemeriksaan manual |
| NFR-7 | Pembatasan | 30 permintaan per menit per akun | Kelebihan 429 |

## 15. Keamanan dan Privasi

| Ancaman | Penanganan |
|---|---|
| Mengunduh pengingat pinjaman orang lain dengan menebak ID | Filter pemilik dan 404 (BR-2) |
| Injeksi baris pada file (CRLF injection lewat judul) | Escape baris baru dan karakter khusus (FR-7) |
| Kebocoran data pribadi lewat file yang dibagikan | File tidak memuat nama, NIM, atau email (BR-7) |
| XSS lewat tautan Google Kalender | Semua nilai di-encode URL; tautan memakai `rel="noopener noreferrer"` |

**Privasi:** file berisi judul buku yang dipinjam, yang merupakan data kebiasaan membaca; file disimpan di perangkat anggota dan tidak dibagikan oleh sistem.

## 16. Pemantauan dan Logging

Log permintaan biasa (method, path, status). Tidak ada isi file yang dicatat. Tidak ada metrik atau alert baru.

## 17. Strategi Pengujian dan Test Case

| Tingkat | Cakupan |
|---|---|
| Unit backend | Fungsi escape, pelipat baris, penyusun tanggal zona kampus, penyusun `.ics` |
| Integrasi API | Otorisasi, status pinjaman, header respons |
| Validasi format | Parse hasil dengan pustaka iCalendar (mis. `ical.js`) dalam test |
| Manual | Buka file di iPhone, Android, dan Google Kalender |

| ID | Skenario | Hasil yang diharapkan | AC |
|---|---|---|---|
| TC-1 | Unduh untuk pinjaman aktif sendiri | 200; `text/calendar`; nama berkas benar | AC-1 |
| TC-2 | Parse file dengan pustaka iCalendar | Tanpa galat; satu `VEVENT`, satu `VALARM` | AC-2 |
| TC-3 | Jatuh tempo 21 Des | `DTSTART:20261221T090000`, `DTEND:20261221T100000` | AC-3 |
| TC-4 | Jatuh tempo 23.59 WITA (15.59 UTC) | Tanggal acara tetap tanggal zona kampus | AC-3 |
| TC-5 | Perpanjang lalu unduh lagi | `UID` sama; `SEQUENCE` naik 1 | AC-4 |
| TC-6 | Judul "Basis Data, Lanjut; Edisi 2" | Karakter di-escape; parse berhasil | AC-5 |
| TC-7 | Judul 200 karakter dan berisi huruf non-Latin | Baris terlipat; UTF-8 utuh; `SUMMARY` terpotong 120 | AC-5 |
| TC-8 | Judul berisi baris baru | Tidak ada baris tambahan pada file | AC-6 |
| TC-9 | Pinjaman milik orang lain | 404 | AC-7 |
| TC-10 | Pinjaman `RETURNED` | 409 `LOAN_NOT_ACTIVE` | AC-8 |
| TC-11 | ID bukan UUID | 400 | AC-8 |
| TC-12 | Periksa isi file | Tanpa nama, NIM, atau email | AC-9 |
| TC-13 | Tautan Google Kalender | Terbuka dengan judul, tanggal, dan keterangan terisi | AC-10 |
| TC-14 | Buka file di Safari iPhone | Dialog tambah ke kalender muncul; alarm 1 hari sebelumnya terpasang | AC-11 |
| TC-15 | Buka file di Android Chrome | Terbuka di aplikasi kalender, atau pengguna memakai Google Kalender | AC-11 |
| TC-16 | Tambah ulang setelah perpanjangan di Apple Calendar | Acara diperbarui, bukan duplikat | AC-12 |
| TC-17 | Setelah perpanjangan | Pesan ajakan memperbarui tampil | AC-13 |
| TC-18 | Ukur waktu respons | ≤ 200 ms p95 | AC-14 |
| TC-19 | Dengan keyboard dan 360 px | Menu terjangkau | AC-15 |

## 18. Acceptance Criteria

| ID | Kriteria | Kebutuhan |
|---|---|---|
| AC-1 | Pinjaman aktif sendiri menghasilkan file `.ics` dengan header yang benar | FR-1, FR-8 |
| AC-2 | File valid menurut parser iCalendar dan memuat satu acara dan satu alarm | FR-2, NFR-3 |
| AC-3 | Tanggal acara sesuai tanggal jatuh tempo zona kampus, pukul 09.00 waktu lokal | FR-3, BR-4, G-3 |
| AC-4 | `UID` tetap dan `SEQUENCE` mengikuti `renewCount` | FR-4, G-4 |
| AC-5 | Teks diescape dan dilipat dengan benar | FR-7 |
| AC-6 | Tidak ada injeksi baris dari judul | FR-7 |
| AC-7 | Pinjaman orang lain dijawab 404 | FR-9, BR-2, G-6 |
| AC-8 | Pinjaman tidak aktif dan ID tidak valid ditolak | FR-9 |
| AC-9 | File tidak memuat data pribadi | BR-7 |
| AC-10 | Pilihan Google Kalender membuka acara terisi | FR-11 |
| AC-11 | File terbuka dan dapat disimpan di iPhone dan Android | NFR-2, G-2 |
| AC-12 | Menambah ulang memperbarui acara pada kalender yang mendukung | FR-4, FR-14 |
| AC-13 | Ajakan memperbarui tampil setelah perpanjangan | FR-13 |
| AC-14 | Waktu respons memenuhi target | NFR-1 |
| AC-15 | Menu dapat dipakai dengan keyboard dan di 360 px | NFR-6 |

## 19. Definition of Done

- [ ] Semua FR dan NFR terpenuhi, semua AC lolos.
- [ ] Test unit dan integrasi lolos, termasuk parse dengan pustaka iCalendar.
- [ ] Uji manual TC-1 sampai TC-19 dicatat hasilnya, termasuk iPhone dan Android asli.
- [ ] Route Next.js `/api/loans/[id]/calendar` berfungsi dengan cookie sesi.
- [ ] Endpoint terdokumentasi di Swagger.

## 20. Dependensi dan Asumsi

**Dependensi:** F-04 (pinjaman), F-06 (perpanjangan, `renewCount`), F-07 (tombol di daftar), F-02 (sesi dan proxy `/api`).

**Asumsi**
- Anggota memakai aplikasi kalender di HP.
- Perilaku alarm pada Android dapat berbeda dari iPhone (BR-6).
- Zona waktu kampus WITA.

## 21. Risiko dan Rilis

| Risiko | Penanganan |
|---|---|
| Alarm di Google Calendar mengabaikan `VALARM` | Acara tetap tercatat dan notifikasi bawaan kalender muncul; label peringatan di aplikasi sebagai cadangan; dicatat sebagai batasan |
| Acara menjadi duplikat setelah perpanjangan di sebagian aplikasi | `UID` dan `SEQUENCE` dipertahankan; panduan menghapus acara lama |
| File rusak karena karakter khusus pada judul | Fungsi escape dan pelipat diuji penuh |
| Anggota lupa menghapus acara setelah mengembalikan buku | Dicatat sebagai batasan file statis |

**Rilis:** satu tahap setelah F-06 dan F-07.

## 22. Keputusan dan Pertanyaan Terbuka

| ID | Soal | Keputusan |
|---|---|---|
| K-1 | Teknologi | File `.ics` ditambah tautan Google Kalender; feed langganan ditunda |
| K-2 | Waktu acara | 09.00 waktu lokal perangkat di tanggal jatuh tempo, tanpa zona waktu |
| K-3 | Alarm | 1 hari sebelumnya |
| K-4 | Pembuatan file | Saat diminta, tidak disimpan |
| K-5 | Unduhan | Lewat route Next.js agar tautan biasa dapat dipakai |

Tidak ada pertanyaan terbuka.