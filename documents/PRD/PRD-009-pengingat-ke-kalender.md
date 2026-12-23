# PRD-009 — Pengingat ke Kalender

## 1. Informasi Dokumen

| Item | Isi |
|---|---|
| ID | PRD-009 |
| Versi | 0.2 |
| Status | Draf, menunggu pemeriksaan |
| Tanggal | 2026-12-14 |
| Penanggung jawab | [isi nama penanggung jawab] |
| Fitur | F-09 Pengingat ke kalender |
| Proses terkait | P-09 Pengingat Jatuh Tempo (BPMN P-09) |
| Modul | Sirkulasi (`loans`, bagian kalender) |
| Aplikasi | `libscan-frontend` (server actions), `libscan-backend` |
| Fitur terkait | F-04 Peminjaman, F-06 Perpanjangan, F-07 Pinjaman saya |

## 2. Ringkasan

Anggota dapat menambahkan jatuh tempo sebuah pinjaman ke aplikasi kalender bawaan HP-nya dengan satu ketukan. Menekan **Tambah ke Kalender** langsung membuka aplikasi kalender bawaan perangkat dengan acara yang sudah terisi: **Apple Calendar** di iPhone/iPad dan **Google Calendar** di Android. Tidak ada langkah mengunduh berkas `.ics` lebih dahulu. Acara berisi judul buku, tanggal jatuh tempo, dan alarm pengingat. Fitur ini tidak mengirim pesan apa pun dari server; pengingat berjalan di perangkat anggota.

## 3. Latar Belakang dan Masalah

- Anggota sering lupa tanggal jatuh tempo sehingga terkena denda.
- Aplikasi tidak mengirim notifikasi luar (email, WhatsApp), sehingga perlu cara pengingat yang bekerja di luar aplikasi tanpa biaya dan tanpa server tambahan.
- Aplikasi kalender bawaan (Apple Calendar di iPhone, Google Calendar di Android) sudah dipakai sehari-hari.
- Pinjaman yang diperpanjang mengubah tanggal jatuh tempo, sehingga acara lama di kalender menjadi salah.

## 4. Tujuan

| ID | Tujuan | Ukuran berhasil |
|---|---|---|
| G-1 | Pengingat dalam satu ketukan | Anggota menambahkan acara ke kalender dalam ≤ 3 ketukan dari Pinjaman Saya, tanpa langkah unduh berkas |
| G-2 | Membuka aplikasi kalender bawaan | Di iPhone membuka Apple Calendar; di Android membuka Google Calendar |
| G-3 | Tanggal benar | Acara jatuh pada tanggal jatuh tempo menurut zona waktu kampus |
| G-4 | Pembaruan setelah perpanjangan | Menambahkan ulang setelah perpanjangan memperbarui acara yang sama pada kalender yang mendukung pembaruan |
| G-5 | Tanpa biaya dan tanpa server tambahan | 0 layanan baru; 0 pesan keluar |
| G-6 | Hanya milik sendiri | Anggota tidak dapat membuka pengingat pinjaman orang lain |

## 5. Scope

**Dikerjakan**
- Tombol "Tambah ke Kalender" yang langsung membuka aplikasi kalender bawaan perangkat (Apple Calendar di iOS, Google Calendar di Android) dengan acara terisi.
- Ajakan memperbarui pengingat setelah perpanjangan.

**Ditunda**
- Feed kalender langganan yang berubah otomatis.
- Menghapus acara dari kalender saat buku dikembalikan.
- Beberapa alarm yang dapat dipilih anggota.

**Tidak dikerjakan**
- Notifikasi email, WhatsApp, atau push.
- Integrasi API Google Calendar atau OAuth.
- Mengunduh berkas `.ics` sebagai langkah terpisah.

## 6. Pengguna dan Hak Akses

Pengguna: semua peran yang login atas pinjamannya sendiri. Pinjaman orang lain tidak dapat dibuka.

## 7. User Story

- **US-1** Sebagai anggota, saya ingin menambahkan jatuh tempo ke kalender HP dengan satu ketukan, supaya diingatkan tanpa membuka aplikasi perpustakaan.
- **US-2** Sebagai anggota iPhone, saya ingin tombol kalender langsung membuka Apple Calendar dengan acara terisi, supaya tidak perlu mengunduh berkas.
- **US-3** Sebagai anggota Android, saya ingin tombol kalender langsung membuka Google Calendar dengan acara terisi, supaya tidak mengetik.
- **US-4** Sebagai anggota yang memperpanjang pinjaman, saya ingin memperbarui pengingat, supaya tanggalnya benar.
- **US-5** Sebagai anggota, saya ingin acara berisi judul buku dan petunjuk singkat, supaya jelas buku apa yang harus dikembalikan.
- **US-6** Sebagai pengelola, saya ingin fitur ini tidak membocorkan data pinjaman orang lain, supaya privasi terjaga.

## 8. Kebutuhan Fungsional

| ID | Kebutuhan | Story |
|---|---|---|
| FR-1 | Tombol **Tambah ke Kalender** pada pinjaman aktif membuka aplikasi kalender bawaan perangkat dengan acara terisi; tidak ada unduhan berkas `.ics` | US-1, US-2, US-3 |
| FR-2 | Isi acara mengikuti RFC 5545: `BEGIN:VCALENDAR`, `VERSION:2.0`, `PRODID`, satu `VEVENT` berisi `UID`, `SEQUENCE`, `DTSTAMP`, `DTSTART`, `DTEND`, `SUMMARY`, `DESCRIPTION`, dan satu `VALARM` | US-1 |
| FR-3 | Acara berlangsung pada tanggal jatuh tempo pukul 09.00 sampai 10.00 sebagai waktu lokal perangkat ("floating time", tanpa zona waktu), tanggal diambil dari jatuh tempo menurut zona waktu kampus | US-1 |
| FR-4 | `UID` tetap untuk satu pinjaman (`loan-<id>@perpustakaan-qr`); `SEQUENCE` sama dengan `renewCount` sehingga menambahkan ulang setelah perpanjangan dianggap pembaruan | US-4 |
| FR-5 | Alarm: pemicu `-P1D` (1 hari sebelum acara) dengan tindakan `DISPLAY` dan teks pengingat | US-1 |
| FR-6 | `SUMMARY`: "Kembalikan buku: <judul>"; `DESCRIPTION`: kode eksemplar, tanggal jatuh tempo, dan "Denda berlaku bila terlambat. Kembalikan ke petugas perpustakaan." | US-5 |
| FR-7 | Teks yang dimasukkan ke acara di-escape sesuai RFC 5545 (koma, titik koma, garis miring terbalik, baris baru), baris dilipat pada 75 oktet, pemisah baris `CRLF` | US-1 |
| FR-8 | Di iPhone/iPad tombol membuka Apple Calendar lewat tautan `data:text/calendar` (tidak mengunduh berkas); di Android tombol membuka Google Calendar lewat tautan templat | US-2, US-3 |
| FR-9 | Tombol hanya tampil untuk pinjaman `ACTIVE` milik anggota yang login | US-6 |
| FR-10 | Tombol hanya tampil untuk pinjaman milik pemanggil; pinjaman orang lain tidak ditawari | US-6 |
| FR-11 | Tautan Google Calendar membuka `https://calendar.google.com/calendar/render?action=TEMPLATE&text=...&dates=...&details=...&ctz=...` dengan semua nilai di-encode | US-3 |
| FR-12 | Tombol memilih aplikasi kalender sesuai perangkat: Apple Calendar untuk iOS/iPadOS, Google Calendar untuk perangkat lain | US-2, US-3 |
| FR-13 | Setelah perpanjangan berhasil, halaman menampilkan "Perbarui pengingat kalender" yang membuka jalur yang sama | US-4 |
| FR-14 | Panduan singkat: "Jika kamu sudah menambahkan sebelumnya, menambahkan lagi akan memperbarui acara pada kebanyakan aplikasi kalender" | US-4 |

## 9. Aturan Bisnis

| ID | Aturan |
|---|---|
| BR-1 | Fitur hanya untuk pinjaman `ACTIVE`; pinjaman `RETURNED`/`LOST` tidak menampilkan tombol |
| BR-2 | Pengingat pinjaman hanya dapat dibuka oleh pemilik pinjaman |
| BR-3 | Pengingat tidak dikirim dari server; seluruh alarm berjalan di perangkat anggota |
| BR-4 | Acara pada pukul 09.00 waktu lokal perangkat di tanggal jatuh tempo; alarm 1 hari sebelumnya |
| BR-5 | Acara bersifat statis: tidak berubah otomatis saat pinjaman diperpanjang atau dikembalikan; anggota perlu menambah ulang setelah perpanjangan, dan menghapus acara sendiri setelah mengembalikan |
| BR-6 | Perilaku alarm bergantung pada aplikasi kalender; sebagian aplikasi (misalnya Google Calendar) mengabaikan alarm di dalam acara dan memakai pengaturan notifikasi bawaannya |
| BR-7 | Isi acara tidak memuat data pribadi anggota (tanpa nama, NIM, atau email) |
| BR-8 | Tidak ada penyimpanan di database; acara disusun saat tombol ditekan |

**Contoh isi acara** (pinjaman buku "Basis Data, Lanjut" jatuh tempo 21 Des 2026, `renewCount` 0)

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
  A["Anggota di /my-loans menekan Tambah ke Kalender"] --> B{"Perangkat?"}
  B -- "iPhone/iPad" --> C["Susun acara; buka data:text/calendar"]
  C --> D["Apple Calendar terbuka dengan acara terisi"]
  B -- "Android" --> E["Susun tautan templat Google Calendar"]
  E --> F["Google Calendar terbuka dengan acara terisi"]
  D --> G["Anggota menyimpan acara"]
  F --> G
  G --> H["Alarm berbunyi sesuai kalender perangkat"]
```

Proses lengkap per aktor ada di BPMN P-09.

**Tautan Google Kalender (contoh)**
`https://calendar.google.com/calendar/render?action=TEMPLATE&text=Kembalikan%20buku%3A%20Basis%20Data%20Lanjut&dates=20261221T090000/20261221T100000&details=Kode%20eksemplar%20BK-000123.%20Denda%20berlaku%20bila%20terlambat.&ctz=Asia%2FMakassar`

## 11. Data dan API

Tidak ada tabel baru; membaca `Loan`, `BookCopy`, `Book`.

| Method | Path | Isi | Akses |
|---|---|---|---|
| — | (tanpa endpoint) | Acara disusun di sisi klien dari data pinjaman yang sudah tampil di halaman | Semua peran login (milik sendiri) |

Tidak ada endpoint pembuat berkas `.ics`; tombol menyusun acara di perangkat.

**Penyusunan tanggal:** tanggal acara diambil dari `dueDate` yang dikonversi ke zona `APP_TIMEZONE`, lalu ditulis sebagai tanggal kalender (`YYYYMMDD`) dengan jam tetap 09.00 sampai 10.00. Tidak memakai `Z` agar kalender memakai zona waktu perangkat.

**Konfigurasi:** `APP_TIMEZONE=Asia/Makassar`.

**Pustaka:** disarankan membuat string sendiri dengan fungsi pelipat baris dan pelolos karakter yang diuji; alternatif `ical-generator`.

## 12. Tampilan

Di `/my-loans` pada setiap pinjaman aktif:
- Tombol **Tambah ke Kalender** yang langsung membuka aplikasi kalender bawaan perangkat dengan acara terisi.
- Teks bantuan: "Pengingat berbunyi 1 hari sebelum jatuh tempo. Jika buku diperpanjang, tambahkan lagi untuk memperbarui."
- Setelah perpanjangan: pesan sukses dengan tautan "Perbarui pengingat kalender".

Keadaan: gagal membuka kalender (pesan dan tombol coba lagi), pinjaman tidak lagi aktif (tombol tidak tampil). Tombol dapat dipakai dengan keyboard dan pada layar 360 px.

## 13. Kasus Tidak Normal

| Kasus | Perilaku |
|---|---|
| Pinjaman sudah `RETURNED` atau `LOST` | Tombol tidak tampil di daftar |
| Judul berisi koma, titik koma, garis miring terbalik, atau baris baru | Di-escape; acara tetap valid |
| Judul sangat panjang | Baris dilipat pada 75 oktet; `SUMMARY` dipotong pada 120 karakter |
| Judul berisi huruf non-Latin atau emoji | Disimpan sebagai UTF-8; lipat baris dilakukan pada batas karakter, bukan di tengah byte |
| Jatuh tempo hari ini dan pukul 09.00 sudah lewat | Acara tetap dibuat; kalender menampilkan acara hari ini |
| iPhone | Apple Calendar terbuka dengan acara terisi (FR-8) |
| Android tanpa aplikasi Google Kalender | Pengguna dapat memasang Google Kalender; perangkat dengan kalender bawaan lain memakai aplikasi tersebut |
| Perpanjangan terjadi setelah acara ditambahkan | Acara lama tetap; menambah ulang memperbarui (UID sama, SEQUENCE naik) pada kalender yang mendukung; sebagian kalender membuat duplikat |
| Pinjaman dikembalikan | Acara tetap di kalender sampai dihapus anggota (BR-5) |
| Aplikasi kalender mengabaikan alarm | Pengingat tetap muncul sesuai notifikasi bawaan kalender (BR-6) |

## 14. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan | Target |
|---|---|---|---|
| NFR-1 | Performa | Tombol membuka kalender | ≤ 200 ms p95 |
| NFR-2 | Kompatibilitas | Acara terbuka di Apple Calendar (iOS dan macOS), Google Calendar (Android) | Diuji pada minimal iPhone dan Android |
| NFR-3 | Kepatuhan format | Acara lolos parser iCalendar | 0 galat parse pada kasus uji |
| NFR-4 | Keamanan | Hanya pemilik pinjaman; tanpa data pribadi di dalam acara | Terverifikasi uji |
| NFR-5 | Infrastruktur | Tanpa tabel, layanan, atau pesan keluar baru | 0 |
| NFR-6 | Aksesibilitas | Tombol dapat dipakai dengan keyboard dan layar 360 px | Lolos pemeriksaan manual |

## 15. Keamanan dan Privasi

| Ancaman | Penanganan |
|---|---|
| Membuka pengingat pinjaman orang lain | Tombol hanya tampil pada pinjaman milik pemanggil (BR-2) |
| Injeksi baris pada acara (CRLF injection lewat judul) | Escape baris baru dan karakter khusus (FR-7) |
| Kebocoran data pribadi lewat acara yang dibagikan | Acara tidak memuat nama, NIM, atau email (BR-7) |
| XSS lewat tautan Google Calendar | Semua nilai di-encode URL |

**Privasi:** acara berisi judul buku yang dipinjam, yang merupakan data kebiasaan membaca; acara disimpan di perangkat anggota dan tidak dibagikan oleh sistem.

## 16. Pemantauan dan Logging

Tidak ada permintaan jaringan khusus fitur ini; log permintaan biasa berlaku. Tidak ada isi acara yang dicatat. Tidak ada metrik atau alert baru.

## 17. Strategi Pengujian dan Test Case

| Tingkat | Cakupan |
|---|---|
| Unit frontend | Fungsi escape, pelipat baris, penyusun tanggal zona kampus, penyusun tautan Apple Calendar dan Google Calendar, pemilihan perangkat |
| Validasi format | Parse hasil dengan pustaka iCalendar (mis. `ical.js`) dalam test |
| Manual | Buka di iPhone (Apple Calendar) dan Android (Google Calendar) |

| ID | Skenario | Hasil yang diharapkan | AC |
|---|---|---|---|
| TC-1 | Tekan Tambah ke Kalender di iPhone | Apple Calendar terbuka dengan acara terisi; tidak ada berkas yang diunduh | AC-1 |
| TC-2 | Tekan Tambah ke Kalender di Android | Google Calendar terbuka dengan acara terisi | AC-1 |
| TC-3 | Parse acara dengan pustaka iCalendar | Tanpa galat; satu `VEVENT`, satu `VALARM` | AC-2 |
| TC-4 | Jatuh tempo 21 Des | `DTSTART:20261221T090000`, `DTEND:20261221T100000` | AC-3 |
| TC-5 | Jatuh tempo 23.59 WITA (15.59 UTC) | Tanggal acara tetap tanggal zona kampus | AC-3 |
| TC-6 | Perpanjang lalu tambah ulang | `UID` sama; `SEQUENCE` naik 1 | AC-4 |
| TC-7 | Judul "Basis Data, Lanjut; Edisi 2" | Karakter di-escape; parse berhasil | AC-5 |
| TC-8 | Judul 200 karakter dan berisi huruf non-Latin | Baris terlipat; UTF-8 utuh; `SUMMARY` terpotong 120 | AC-5 |
| TC-9 | Judul berisi baris baru | Tidak ada baris tambahan pada acara | AC-6 |
| TC-10 | Periksa isi acara | Tanpa nama, NIM, atau email | AC-9 |
| TC-11 | Tautan Google Kalender | Terbuka dengan judul, tanggal, dan keterangan terisi | AC-10 |
| TC-12 | Tambah ulang setelah perpanjangan di Apple Calendar | Acara diperbarui, bukan duplikat | AC-12 |
| TC-13 | Setelah perpanjangan | Pesan ajakan memperbarui tampil | AC-13 |
| TC-14 | Ukur waktu membuka kalender | ≤ 200 ms p95 | AC-14 |
| TC-15 | Dengan keyboard dan 360 px | Tombol terjangkau | AC-15 |

## 18. Acceptance Criteria

| ID | Kriteria | Kebutuhan |
|---|---|---|
| AC-1 | Tombol membuka aplikasi kalender bawaan perangkat (Apple Calendar di iPhone, Google Calendar di Android) dengan acara terisi; tidak ada unduhan berkas `.ics` | FR-1, FR-8, FR-12 |
| AC-2 | Acara valid menurut parser iCalendar dan memuat satu acara dan satu alarm | FR-2, NFR-3 |
| AC-3 | Tanggal acara sesuai tanggal jatuh tempo zona kampus, pukul 09.00 waktu lokal | FR-3, BR-4, G-3 |
| AC-4 | `UID` tetap dan `SEQUENCE` mengikuti `renewCount` | FR-4, G-4 |
| AC-5 | Teks diescape dan dilipat dengan benar | FR-7 |
| AC-6 | Tidak ada injeksi baris dari judul | FR-7 |
| AC-7 | Tombol hanya tampil pada pinjaman aktif milik pemanggil | FR-9, FR-10, BR-2, G-6 |
| AC-9 | Acara tidak memuat data pribadi | BR-7 |
| AC-10 | Pilihan Google Kalender membuka acara terisi | FR-11 |
| AC-11 | Acara terbuka dan dapat disimpan di iPhone dan Android | NFR-2, G-2 |
| AC-12 | Menambah ulang memperbarui acara pada kalender yang mendukung | FR-4, FR-14 |
| AC-13 | Ajakan memperbarui tampil setelah perpanjangan | FR-13 |
| AC-14 | Waktu respons memenuhi target | NFR-1 |
| AC-15 | Tombol dapat dipakai dengan keyboard dan di 360 px | NFR-6 |

## 19. Definition of Done

- [ ] Semua FR dan NFR terpenuhi, semua AC lolos.
- [ ] Test unit lolos, termasuk parse dengan pustaka iCalendar.
- [ ] Uji manual TC-1 sampai TC-15 dicatat hasilnya, termasuk iPhone dan Android asli.
- [ ] Tombol membuka aplikasi kalender bawaan perangkat tanpa langkah unduh berkas.

## 20. Dependensi dan Asumsi

**Dependensi:** F-04 (pinjaman), F-06 (perpanjangan, `renewCount`), F-07 (tombol di daftar), F-02 (sesi).

**Asumsi**
- Anggota memakai aplikasi kalender bawaan di HP.
- Perilaku alarm pada Android dapat berbeda dari iPhone (BR-6).
- Zona waktu kampus WITA.

## 21. Risiko dan Rilis

| Risiko | Penanganan |
|---|---|
| Alarm di Google Calendar mengabaikan `VALARM` | Acara tetap tercatat dan notifikasi bawaan kalender muncul; label peringatan di aplikasi sebagai cadangan; dicatat sebagai batasan |
| Acara menjadi duplikat setelah perpanjangan di sebagian aplikasi | `UID` dan `SEQUENCE` dipertahankan; panduan menghapus acara lama |
| Acara rusak karena karakter khusus pada judul | Fungsi escape dan pelipat diuji penuh |
| Anggota lupa menghapus acara setelah mengembalikan buku | Dicatat sebagai batasan acara statis |
| Perangkat tidak punya aplikasi kalender bawaan | Anggota memasang aplikasi kalender; tautan tetap membuka kalender yang tersedia |

**Rilis:** satu tahap setelah F-06 dan F-07.

## 22. Keputusan dan Pertanyaan Terbuka

| ID | Soal | Keputusan |
|---|---|---|
| K-1 | Teknologi | Tautan langsung ke aplikasi kalender bawaan perangkat; tanpa unduhan `.ics`; feed langganan ditunda |
| K-2 | Waktu acara | 09.00 waktu lokal perangkat di tanggal jatuh tempo, tanpa zona waktu |
| K-3 | Alarm | 1 hari sebelumnya |
| K-4 | Pembuatan acara | Saat tombol ditekan, di sisi klien; tidak disimpan di server |
| K-5 | Apple Calendar | Lewat `data:text/calendar` (langsung membuka Apple Calendar) |
| K-6 | Google Calendar | Lewat tautan templat `calendar.google.com/calendar/render` |

Tidak ada pertanyaan terbuka.
