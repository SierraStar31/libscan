# PRD-017 — Lupa Password

## 1. Informasi Dokumen

| Item | Isi |
|---|---|
| ID | PRD-017 |
| Versi | 0.1 |
| Status | Draf, menunggu pemeriksaan |
| Tanggal | 2026-12-14 |
| Penanggung jawab | [isi nama penanggung jawab] |
| Fitur | F-17 Lupa password (fitur baru, belum ada di Business Process dan BPMN) |
| Proses terkait | P-13 Lupa Password (proses baru; perlu ditambahkan ke Business Process dan BPMN) |
| Modul | Autentikasi (`auth`) |
| Aplikasi | `perpustakaan-api`, `perpustakaan-web` |
| Fitur terkait | F-01 Registrasi (tabel token yang sama), F-02 Login (tautan Lupa password, `passwordChangedAt`), F-16 Kelola akun (password awal petugas) |

## 2. Ringkasan

Pengguna yang lupa password dapat menyetel ulang sendiri: memasukkan NIM atau email, menerima **link reset** di email, lalu menetapkan password baru. Link berlaku **1 jam**, sekali pakai, dan sistem selalu merespons dengan pesan yang sama tanpa memberi tahu apakah akun ada. Setelah password diganti, seluruh sesi lama otomatis tidak berlaku dan pengguna menerima email pemberitahuan. Fitur ini memakai ulang tabel token dan infrastruktur email dari verifikasi akun (PRD-001).

## 3. Latar Belakang dan Masalah

- Tanpa fitur ini, pengguna yang lupa password terkunci dan hanya dapat dibantu dengan campur tangan manual di basis data.
- Petugas dan admin yang dibuat admin menerima password awal dan perlu cara menetapkan password sendiri (PRD-016).
- Jalur reset adalah sasaran serangan umum: pengambilalihan akun, penebakan akun terdaftar, dan pengiriman email massal ke orang lain.
- Sesi yang sudah berjalan di perangkat yang hilang atau diretas harus mati setelah password diganti.

## 4. Tujuan

| ID | Tujuan | Ukuran berhasil |
|---|---|---|
| G-1 | Pengguna dapat memulihkan akunnya sendiri | Reset selesai ≤ 5 menit selama email sampai |
| G-2 | Tidak membocorkan akun terdaftar | Respons dan waktu respons identik untuk akun ada, tidak ada, dan nonaktif |
| G-3 | Token aman | Token acak, hanya hash yang disimpan, berlaku 1 jam, sekali pakai |
| G-4 | Sesi lama mati | 100% token sesi yang diterbitkan sebelum penggantian password ditolak |
| G-5 | Penyalahgunaan dibatasi | Permintaan berlebih per akun dan per IP ditolak |
| G-6 | Pemilik tahu bila terjadi perubahan | Email pemberitahuan terkirim setelah password diganti |

## 5. Scope

**Dikerjakan**
- Permintaan reset lewat NIM atau email, pengiriman link reset.
- Halaman atur password baru dengan pengecekan token di muka.
- Penggantian password, pencabutan token, dan penonaktifan sesi lama (`passwordChangedAt`).
- Email pemberitahuan setelah password diganti.
- Tautan "Lupa password?" pada halaman login.

**Ditunda**
- Ubah password saat sudah login (butuh password lama).
- Pemulihan lewat pertanyaan keamanan, SMS, atau WhatsApp.
- Daftar riwayat perubahan password.
- Pengunci akun otomatis setelah banyak permintaan reset.

**Tidak dikerjakan**
- Reset password oleh admin atas nama pengguna.
- Login otomatis setelah reset.

## 6. Pengguna dan Hak Akses

Pengguna: semua orang yang punya akun (anggota, petugas, admin), tanpa perlu login. Semua endpoint publik dengan pembatasan laju. Akun `PENDING` yang meminta reset diperlakukan sebagai permintaan kirim ulang link verifikasi (BR-6).

## 7. User Story

- **US-1** Sebagai anggota yang lupa password, saya ingin menyetel ulang lewat email kampus, supaya bisa masuk lagi.
- **US-2** Sebagai petugas atau admin yang menerima password awal, saya ingin menetapkan password sendiri, supaya hanya saya yang mengetahuinya.
- **US-3** Sebagai pemilik akun, saya ingin link reset kedaluwarsa dan sekali pakai, supaya tidak dapat disalahgunakan.
- **US-4** Sebagai pemilik akun, saya ingin sesi lama di perangkat lain berakhir setelah password diganti, supaya akun aman bila perangkat hilang.
- **US-5** Sebagai pemilik akun, saya ingin diberi tahu lewat email bila password saya diganti, supaya tahu bila bukan saya pelakunya.
- **US-6** Sebagai pengelola, saya ingin sistem tidak mengungkap akun mana yang terdaftar, supaya tidak ada yang dapat memetakan pengguna.
- **US-7** Sebagai pengelola, saya ingin permintaan reset dibatasi, supaya tidak dipakai membanjiri kotak masuk orang lain.

## 8. Kebutuhan Fungsional

| ID | Kebutuhan | Story |
|---|---|---|
| FR-1 | Halaman `/forgot-password` memiliki kolom "NIM atau email" dan tombol Kirim link; tautannya tersedia dari halaman login | US-1 |
| FR-2 | `POST /auth/forgot-password` menerima `identifier`; identitas dirapikan dan dikenali sebagai NIM (7 angka) atau email seperti pada login (FR-2 PRD-002) | US-1 |
| FR-3 | Respons selalu `202` dengan pesan yang sama, apa pun keadaan akun; waktu respons tidak membedakan keadaan karena email dikirim setelah respons dikembalikan | US-6 |
| FR-4 | Jika akun ditemukan dan `ACTIVE`, sistem membuat token `RESET_PASSWORD` (32 byte acak, hanya hash SHA-256 yang disimpan, berlaku 1 jam), mencabut token reset lama akun itu, dan mengirim link `{APP_URL}/reset-password?token=...` ke email akun | US-1, US-3 |
| FR-5 | Jika akun `PENDING`, sistem mengirim ulang link verifikasi (aturan kirim ulang PRD-001) dan bukan link reset; jika `INACTIVE` atau tidak ditemukan, tidak ada email dikirim | US-6 |
| FR-6 | Pembatasan: maksimal 3 token reset per akun dalam 1 jam dan jeda minimal 60 detik; maksimal 5 permintaan per menit per IP; melebihi batas tidak mengirim email, dan respons tetap `202` yang sama (agar batas tidak membuka informasi) | US-7 |
| FR-7 | Halaman `/reset-password?token=...` memanggil `POST /auth/validate-reset-token` lebih dulu; jika token valid, menampilkan form password baru; jika tidak, menampilkan pesan sesuai keadaannya | US-3 |
| FR-8 | Form menampilkan kolom password baru dan konfirmasi dengan aturan password (8 sampai 64 karakter, minimal satu huruf dan satu angka) beserta indikator persyaratan | US-1 |
| FR-9 | `POST /auth/reset-password` menerima `token` dan `password`; bila token valid, belum dipakai, dan belum kedaluwarsa, sistem mengganti hash password, mengisi `passwordChangedAt`, menandai token terpakai, dan mencabut token reset lain milik akun itu, semuanya dalam satu transaksi | US-1, US-3 |
| FR-10 | Pemakaian token dilakukan dengan pembaruan bersyarat (`usedAt` masih kosong dan belum kedaluwarsa); bila 0 baris berubah, respons `TOKEN_USED` atau `TOKEN_EXPIRED` | US-3 |
| FR-11 | Password baru tidak boleh sama dengan password saat ini (dibandingkan dengan hash bcrypt); bila sama, ditolak dengan 400 pada kolom password | US-1 |
| FR-12 | Setelah `passwordChangedAt` terisi, guard login menolak token sesi yang `iat`-nya lebih awal (BR-6 PRD-002) | US-4 |
| FR-13 | Setelah password berhasil diganti, sistem mengirim email pemberitahuan "Password akunmu telah diganti. Jika bukan kamu, hubungi petugas perpustakaan" (dikirim setelah transaksi selesai; kegagalan kirim tidak membatalkan penggantian) | US-5 |
| FR-14 | Setelah berhasil, pengguna diarahkan ke `/login` dengan pesan "Password berhasil diganti, silakan masuk"; tidak ada login otomatis | US-1 |
| FR-15 | Akun `INACTIVE` yang token reset-nya dipakai (misalnya dinonaktifkan setelah token dibuat) ditolak dengan `TOKEN_INVALID` | US-6 |
| FR-16 | Semua pesan galat dan teks berbahasa Indonesia | US-1 |

## 9. Aturan Bisnis

| ID | Aturan |
|---|---|
| BR-1 | Token reset: 32 byte acak dari generator kriptografis; hanya hash SHA-256 yang disimpan; tipe `RESET_PASSWORD`; berlaku `RESET_TOKEN_TTL_MINUTES` (nilai awal 60); sekali pakai |
| BR-2 | Satu akun hanya punya satu token reset aktif; membuat token baru mencabut yang lama |
| BR-3 | Batas permintaan: 3 token reset per akun per jam, jeda 60 detik, 5 permintaan per menit per IP |
| BR-4 | Respons permintaan reset selalu sama untuk semua keadaan akun, termasuk saat dibatasi |
| BR-5 | Link reset dibangun dari `APP_URL`, bukan dari header permintaan (BR-14 PRD-001) |
| BR-6 | Akun `PENDING` yang meminta reset mendapat link verifikasi, bukan link reset; akun `INACTIVE` tidak mendapat email |
| BR-7 | Aturan password sama dengan BR-10 PRD-001: 8 sampai 64 karakter, minimal satu huruf dan satu angka, disimpan sebagai hash bcrypt |
| BR-8 | Password baru tidak boleh sama dengan password lama |
| BR-9 | Setelah password diganti, `passwordChangedAt` diisi dan semua token sesi yang diterbitkan sebelumnya tidak berlaku |
| BR-10 | Penggantian password tidak mengubah status, peran, atau data lain akun |
| BR-11 | Verifikasi token reset dilakukan lewat `POST` dari halaman web, bukan lewat `GET`, agar pemindai tautan email tidak menghabiskan token (BR-13 PRD-001) |
| BR-12 | Email reset dan email pemberitahuan tidak memuat password |
| BR-13 | Link reset dan token tidak ditulis ke log |

**Contoh perjalanan satu akun**

| Waktu | Kejadian | Hasil |
|---|---|---|
| 09.00 | Rina meminta reset lewat NIM | 202; email berisi link terkirim; token A berlaku sampai 10.00 |
| 09.01 | Ia meminta lagi (jeda 60 detik terpenuhi) | 202; token B dibuat, A dicabut |
| 09.05 | Ia membuka link dari token B dan mengisi password baru | Password diganti; `passwordChangedAt` terisi; token B terpakai; email pemberitahuan terkirim |
| 09.06 | Sesi lama di perangkat lain mengakses API | 401; harus masuk lagi |
| 09.07 | Ia membuka link B lagi | Pesan "Link sudah dipakai" |

## 10. Alur

```mermaid
flowchart TD
  A["Pengguna di /login menekan Lupa password"] --> B["Isi NIM atau email"]
  B --> C["POST /auth/forgot-password"]
  C --> D["Respons 202 yang sama untuk semua keadaan"]
  D --> E{"Akun ACTIVE dan di bawah batas?"}
  E -- tidak --> E1["Tidak ada email (atau link verifikasi bila PENDING)"]
  E -- ya --> F["Buat token reset 1 jam, kirim link ke email"]
  F --> G["Pengguna klik link, /reset-password"]
  G --> H["POST /auth/validate-reset-token"]
  H --> I{"Token valid?"}
  I -- tidak --> I1["Pesan: kedaluwarsa, terpakai, atau tidak valid; tawarkan minta baru"]
  I -- ya --> J["Isi password baru"]
  J --> K["POST /auth/reset-password"]
  K --> L["Transaksi: ganti hash, isi passwordChangedAt, token terpakai"]
  L --> M["Kirim email pemberitahuan"]
  M --> N["Arahkan ke /login"]
```

Proses ini belum memiliki diagram BPMN dan belum tercantum pada dokumen Business Process; keduanya perlu ditambahkan sebagai P-13.

## 11. Data dan API

Tabel `VerificationToken` dan enum `TokenType` dari PRD-001 (sudah memuat `RESET_PASSWORD`). Satu kolom tambahan pada `User`: `passwordChangedAt DateTime?` (dipakai juga oleh PRD-002).

| Method | Path | Isi | Akses |
|---|---|---|---|
| POST | `/auth/forgot-password` | Meminta link reset | Publik |
| POST | `/auth/validate-reset-token` | Memeriksa token sebelum menampilkan form | Publik |
| POST | `/auth/reset-password` | Menetapkan password baru | Publik |

**`POST /auth/forgot-password`** — permintaan `{ "identifier": "2412005" }`, respons `202`:
```json
{ "message": "Jika akun terdaftar, link untuk mengatur ulang password telah dikirim ke email akun." }
```
Galat hanya untuk `400` (identitas kosong atau format salah) dan `429` global per IP.

**`POST /auth/validate-reset-token`** — permintaan `{ "token": "<token>" }`, respons `200` `{ "valid": true }`. Galat `400` dengan `code`: `TOKEN_INVALID`, `TOKEN_EXPIRED`, `TOKEN_USED`.

**`POST /auth/reset-password`** — permintaan `{ "token": "<token>", "password": "bukubaru123" }`, respons `200` `{ "message": "Password berhasil diganti." }`. Galat: `400 VALIDATION_FAILED` (password tidak memenuhi aturan atau sama dengan yang lama, dengan `errors` per kolom), `400 TOKEN_INVALID`, `400 TOKEN_EXPIRED`, `400 TOKEN_USED`, `429 RATE_LIMITED`.

**Langkah transaksi `reset-password`**
1. Cari token berdasarkan hash; periksa tipe `RESET_PASSWORD`, `usedAt` kosong, belum kedaluwarsa, dan akun `ACTIVE`.
2. Bandingkan password baru dengan hash lama; tolak bila sama.
3. Perbarui token dengan `updateMany` bersyarat (`usedAt` kosong, belum kedaluwarsa); bila 0 baris berubah, `TOKEN_USED`.
4. Perbarui `User.password` dan `User.passwordChangedAt`.
5. Cabut token reset lain milik akun (`usedAt` diisi).
6. Selesaikan transaksi, lalu kirim email pemberitahuan.

**Konfigurasi:** `RESET_TOKEN_TTL_MINUTES=60`, `APP_URL`, `SMTP_*`, `MAIL_FROM`.

**Isi email reset:** subjek "Atur ulang password Perpustakaan"; salam dengan nama; tombol dan tautan "Atur ulang password"; "Link berlaku 1 jam dan hanya dapat dipakai sekali"; "Jika bukan kamu yang meminta, abaikan email ini; passwordmu tidak berubah."

## 12. Tampilan

**`/forgot-password`**: satu kolom "NIM atau email", tombol Kirim link, tautan Kembali ke login. Setelah dikirim, tampil pesan netral yang sama untuk semua keadaan dan tombol Kirim ulang dengan hitung mundur 60 detik.

**`/reset-password`**

| Keadaan | Tampilan |
|---|---|
| Memeriksa token | Indikator memuat |
| Token valid | Form: password baru, konfirmasi, tombol tampilkan dan sembunyikan, daftar persyaratan password |
| Berhasil | Pesan sukses dan pengalihan ke `/login` |
| Kedaluwarsa | "Link sudah kedaluwarsa" dengan tombol "Minta link baru" |
| Sudah dipakai | "Link sudah dipakai" dengan tombol "Minta link baru" |
| Tidak valid atau tidak ada token | "Link tidak valid" dengan tombol "Minta link baru" |
| Gagal jaringan | Pesan gagal dan tombol Coba lagi |

**`/login`:** tautan "Lupa password?" di bawah kolom password.

Dapat dipakai di 360 px, dengan label terhubung ke kolom dan galat yang dibacakan pembaca layar.

## 13. Kasus Tidak Normal

| Kasus | Perilaku |
|---|---|
| Identitas tidak terdaftar | 202 pesan netral; tidak ada email |
| Akun `INACTIVE` | 202 pesan netral; tidak ada email |
| Akun `PENDING` | 202 pesan netral; link verifikasi dikirim (sesuai batas PRD-001) |
| Batas per akun atau per IP terlampaui | 202 pesan netral tanpa email (per IP: 429 sesuai pembatas global) |
| Format identitas salah | 400 |
| Email gagal terkirim | Tetap 202; kegagalan dicatat di log; pengguna dapat meminta lagi |
| Token kedaluwarsa | `TOKEN_EXPIRED`; tawaran minta link baru |
| Token sudah dipakai atau dicabut oleh permintaan yang lebih baru | `TOKEN_USED` |
| Token ngawur atau terpotong | `TOKEN_INVALID` |
| Password baru terlalu lemah atau sama dengan yang lama | 400 pada kolom password; token tidak terpakai |
| Dua pengiriman form bersamaan dengan token sama | Satu berhasil; yang lain `TOKEN_USED` |
| Akun dinonaktifkan setelah token dibuat | `TOKEN_INVALID` (FR-15) |
| Sesi lama setelah penggantian | 401 pada permintaan berikutnya |
| Pemindai tautan email membuka link | Tidak mengubah apa pun karena tidak memanggil `POST` |
| Pengguna menutup browser sebelum mengisi password | Token tetap berlaku sampai kedaluwarsa atau diganti permintaan baru |
| Pengguna ingat password sebelum memakai link | Link boleh diabaikan; password tidak berubah |

## 14. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan | Target |
|---|---|---|---|
| NFR-1 | Performa | `POST /auth/forgot-password` (tanpa menunggu email) | ≤ 300 ms p95 |
| NFR-2 | Performa | `POST /auth/reset-password` | ≤ 800 ms p95 (termasuk bcrypt) |
| NFR-3 | Keamanan | Hash token SHA-256, password bcrypt; tidak ada token atau password di log | 0 kejadian |
| NFR-4 | Keamanan | Respons dan waktu respons tidak membedakan keadaan akun | Selisih waktu tidak bermakna pada uji |
| NFR-5 | Keamanan | Pembatasan laju (BR-3) | Kelebihan ditolak atau diabaikan tanpa email |
| NFR-6 | Konkurensi | Pemakaian token bersamaan | Tepat satu berhasil |
| NFR-7 | Integritas | Pergantian password, token, dan `passwordChangedAt` | Satu transaksi |
| NFR-8 | Keandalan | Kegagalan SMTP tidak menggagalkan penggantian password | Penggantian tetap berhasil; kegagalan email dicatat |
| NFR-9 | Aksesibilitas | Form dapat dipakai dengan keyboard dan layar 360 px | Lolos pemeriksaan manual |
| NFR-10 | Infrastruktur | Memakai SMTP dan tabel token yang sudah ada | 0 layanan baru |

## 15. Keamanan dan Privasi

| Ancaman | Penanganan |
|---|---|
| Membongkar akun terdaftar | Respons dan waktu sama (FR-3, BR-4); email dikirim setelah respons |
| Menebak atau mencuri token | Token 32 byte acak, hanya hash disimpan, 1 jam, sekali pakai (BR-1) |
| Pemindai tautan menghabiskan token | Pemeriksaan dan pemakaian lewat `POST` dari halaman web (BR-11) |
| Membanjiri kotak masuk orang lain | Batas per akun dan per IP, jeda 60 detik (BR-3) |
| Pengambilalihan akun lewat header `Host` palsu | Link dari `APP_URL` (BR-5) |
| Sesi curian tetap hidup setelah reset | `passwordChangedAt` dan penolakan token lama (BR-9) |
| Pelaku mengganti password tanpa diketahui pemilik | Email pemberitahuan setelah penggantian (FR-13) |
| Token bocor lewat log atau referer | Token tidak dicatat; halaman reset memakai `Referrer-Policy: no-referrer` |
| Password lemah | Aturan password dan larangan sama dengan password lama |

**Privasi:** data yang diproses: NIM atau email, dan hash password. Email hanya dipakai untuk keperluan keamanan akun.

## 16. Pemantauan dan Logging

| Kejadian | Isi log |
|---|---|
| Permintaan reset diproses | ID akun (jika ada), hasil internal (`SENT`, `NO_ACCOUNT`, `INACTIVE`, `RATE_LIMITED`); tanpa mengubah respons |
| Password diganti | ID akun, waktu |
| Token ditolak | Kode alasan |
| Email gagal terkirim | ID akun, penyebab singkat |

Diperhatikan: lonjakan permintaan reset dari satu IP, banyaknya `TOKEN_EXPIRED` (tanda email lambat), dan kegagalan SMTP. Tidak ada alert baru.

## 17. Strategi Pengujian dan Test Case

| Tingkat | Cakupan |
|---|---|
| Unit backend | Pembuatan dan hash token, pengenalan identitas, batas permintaan, aturan password, perbandingan dengan password lama |
| Integrasi API | Alur penuh, semua keadaan akun, token tidak valid, sesi lama |
| Konkurensi | Dua pemakaian token bersamaan |
| Keamanan | Perbandingan respons dan waktu respons antar keadaan akun |
| Unit frontend | Keadaan halaman reset dan pesan |
| Manual | Alur dengan email sungguhan atau layanan email uji |

| ID | Skenario | Hasil yang diharapkan | AC |
|---|---|---|---|
| TC-1 | Minta reset dengan NIM akun `ACTIVE` | 202; email berisi link; satu token `RESET_PASSWORD` | AC-1 |
| TC-2 | Minta dengan email | Sama dengan TC-1 | AC-1 |
| TC-3 | Minta untuk identitas tidak terdaftar, akun `INACTIVE` | 202 identik; tidak ada email | AC-2 |
| TC-4 | Bandingkan isi dan waktu respons TC-1 dan TC-3 | Isi sama; selisih waktu tidak bermakna | AC-2 |
| TC-5 | Minta untuk akun `PENDING` | 202; link verifikasi terkirim, bukan link reset | AC-3 |
| TC-6 | Periksa database | Hanya hash token tersimpan; masa berlaku 60 menit | AC-4 |
| TC-7 | Minta dua kali berturut-turut | Token lama dicabut; hanya link terbaru berlaku | AC-5 |
| TC-8 | Minta 4 kali dalam 1 jam dan dua kali dalam 60 detik | Permintaan di atas batas: 202 tanpa email | AC-6 |
| TC-9 | 6 permintaan per menit dari satu IP | Kelebihan 429 | AC-6 |
| TC-10 | Buka halaman reset dengan token valid | Form tampil | AC-7 |
| TC-11 | Token kedaluwarsa, terpakai, ngawur | Pesan dan tombol minta link baru sesuai keadaan | AC-8 |
| TC-12 | Ganti password dengan password valid | 200; hash diganti; `passwordChangedAt` terisi; token terpakai | AC-9 |
| TC-13 | Password lemah dan password sama dengan yang lama | 400 pada kolom password; token masih berlaku | AC-10 |
| TC-14 | Login dengan password lama dan baru | Lama ditolak; baru berhasil | AC-9 |
| TC-15 | Token sesi yang diterbitkan sebelum penggantian | 401 | AC-11 |
| TC-16 | Dua pengiriman form bersamaan | Satu 200; satu `TOKEN_USED` | AC-12 |
| TC-17 | Pakai token setelah akun dinonaktifkan | `TOKEN_INVALID` | AC-13 |
| TC-18 | Periksa email pemberitahuan | Terkirim setelah penggantian; tanpa password | AC-14 |
| TC-19 | Matikan SMTP saat penggantian | Penggantian tetap berhasil; kegagalan dicatat | AC-14 |
| TC-20 | Buka link tanpa menjalankan skrip halaman | Token tetap berlaku | AC-15 |
| TC-21 | Ubah header `Host` lalu minta reset | Link memakai `APP_URL` | AC-16 |
| TC-22 | Periksa log | Tanpa token, password, atau link | AC-17 |
| TC-23 | Ukur waktu respons | Memenuhi NFR-1 dan NFR-2 | AC-18 |
| TC-24 | Setelah berhasil | Diarahkan ke `/login` tanpa login otomatis | AC-19 |
| TC-25 | Akun petugas yang dibuat admin memakai Lupa password | Dapat menetapkan password sendiri | AC-1 |

## 18. Acceptance Criteria

| ID | Kriteria | Kebutuhan |
|---|---|---|
| AC-1 | Akun `ACTIVE` dapat meminta link reset lewat NIM atau email | FR-2, FR-4 |
| AC-2 | Respons dan waktu respons tidak membedakan keadaan akun | FR-3, BR-4, NFR-4, G-2 |
| AC-3 | Akun `PENDING` mendapat link verifikasi, `INACTIVE` tidak mendapat email | FR-5, BR-6 |
| AC-4 | Token acak, hanya hash tersimpan, berlaku 1 jam | FR-4, BR-1, G-3 |
| AC-5 | Satu token aktif per akun | BR-2 |
| AC-6 | Batas permintaan per akun dan per IP ditegakkan tanpa membuka informasi | FR-6, BR-3, G-5 |
| AC-7 | Token diperiksa di muka sebelum form ditampilkan | FR-7 |
| AC-8 | Token kedaluwarsa, terpakai, atau tidak valid ditangani dengan pesan jelas | FR-7, FR-10 |
| AC-9 | Password diganti dan password lama tidak berlaku lagi | FR-9, BR-7 |
| AC-10 | Password baru yang lemah atau sama dengan yang lama ditolak tanpa menghabiskan token | FR-8, FR-11, BR-8 |
| AC-11 | Sesi lama ditolak setelah penggantian | FR-12, BR-9, G-4 |
| AC-12 | Pemakaian token bersamaan hanya berhasil sekali | FR-10, NFR-6 |
| AC-13 | Token akun yang dinonaktifkan ditolak | FR-15 |
| AC-14 | Email pemberitahuan terkirim dan kegagalannya tidak membatalkan penggantian | FR-13, NFR-8, G-6 |
| AC-15 | Membuka link tanpa menjalankan halaman tidak mengubah apa pun | BR-11 |
| AC-16 | Link selalu dari `APP_URL` | BR-5 |
| AC-17 | Log tidak memuat token atau password | NFR-3, BR-13 |
| AC-18 | Waktu respons memenuhi target | NFR-1, NFR-2 |
| AC-19 | Setelah berhasil pengguna diarahkan ke login tanpa login otomatis | FR-14 |

## 19. Definition of Done

- [ ] Semua FR dan NFR terpenuhi, semua AC lolos.
- [ ] Test unit, integrasi, konkurensi, keamanan, dan frontend lolos.
- [ ] Uji manual TC-1 sampai TC-25 dicatat hasilnya, termasuk email sungguhan.
- [ ] Kolom `passwordChangedAt` ada di migrasi dan dipakai oleh guard (PRD-002).
- [ ] Business Process, BPMN (P-13), dan ERD diperbarui untuk fitur ini.
- [ ] Endpoint terdokumentasi di Swagger.

## 20. Dependensi dan Asumsi

**Dependensi:** F-01 (tabel `VerificationToken`, SMTP, aturan password, kirim ulang verifikasi), F-02 (guard memeriksa `passwordChangedAt`, tautan di halaman login), F-16 (petugas memakai fitur ini untuk menetapkan password sendiri).

**Asumsi**
- Email akun masih dapat diakses pemiliknya.
- Layanan SMTP yang sama dengan verifikasi akun tersedia.
- Pengguna tanpa akses email tidak dapat memulihkan akunnya secara mandiri dan perlu bantuan di luar sistem.

## 21. Risiko dan Rilis

| Risiko | Penanganan |
|---|---|
| Email reset masuk spam atau tertunda | Teks sederhana, pengirim konsisten, tombol minta ulang, dan masa berlaku 1 jam yang cukup |
| Pengguna kehilangan akses email | Di luar scope; admin dapat membuat akun baru atau mengurus lewat basis data |
| Penyalahgunaan untuk membanjiri email orang | Batas per akun, jeda, dan batas per IP |
| Penggantian password tidak sah lewat email yang diretas | Email pemberitahuan setelah penggantian; keamanan email di luar kendali sistem |
| Dokumen lain belum memuat fitur ini | Daftar perubahan lintas dokumen dicatat pada indeks PRD |

**Rilis:** satu tahap, setelah F-01 dan F-02; sebaiknya diselesaikan sebelum akun petugas dibagikan.

## 22. Keputusan dan Pertanyaan Terbuka

| ID | Soal | Keputusan |
|---|---|---|
| K-1 | Pengenal permintaan | NIM atau email, sama dengan login |
| K-2 | Respons permintaan | Selalu 202 dengan pesan yang sama; email dikirim setelah respons |
| K-3 | Masa berlaku token | 60 menit, sekali pakai |
| K-4 | Sesi lama | Ditolak lewat `passwordChangedAt` |
| K-5 | Email pemberitahuan | Dikirim setelah penggantian |
| K-6 | Akun `PENDING` | Menerima link verifikasi, bukan link reset |
| K-7 | Login otomatis setelah reset | Tidak |
| K-8 | Ubah password saat login | Ditunda |

Tidak ada pertanyaan terbuka.