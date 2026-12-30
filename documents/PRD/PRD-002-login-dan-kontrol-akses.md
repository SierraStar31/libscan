# PRD-002 — Login dan Kontrol Akses

## 1. Informasi Dokumen

| Item | Isi |
|---|---|
| ID | PRD-002 |
| Versi | 0.1 |
| Status | Draf, menunggu pemeriksaan |
| Tanggal | 2026-12-14 |
| Penanggung jawab | [isi nama penanggung jawab] |
| Fitur | F-02 Login dan kontrol akses |
| Proses terkait | P-02 Login (BPMN P-02) |
| Modul | Autentikasi (`auth`) |
| Aplikasi | `perpustakaan-api` (NestJS + Prisma), `perpustakaan-web` (Next.js) |
| Fitur terkait | F-01 Registrasi (membuat akun), F-16 Kelola akun dan peran (mengubah peran dan status), F-17 Lupa password |

## 2. Ringkasan

Pengguna masuk dengan **NIM atau email** beserta password. Jika benar dan akunnya `ACTIVE`, sistem menerbitkan token sesi (JWT) berumur 8 jam. Seluruh endpoint yang dilindungi memeriksa token itu dan peran pengguna (`MEMBER`, `STAFF`, `ADMIN`), sehingga tiap orang hanya bisa membuka fitur sesuai perannya. Dokumen ini juga menetapkan arsitektur sesi yang dipakai semua fitur lain: browser berbicara ke Next.js, dan Next.js meneruskan permintaan ke NestJS dengan token dari cookie `httpOnly`.

## 3. Latar Belakang dan Masalah

- Sistem memuat data pribadi (NIM, riwayat pinjam, denda) dan operasi yang mengubah data (meminjam, menandai lunas, menghapus buku). Tanpa kontrol akses, anggota bisa membuka menu petugas atau mengubah data orang lain.
- Akun `PENDING` (belum verifikasi email) dan `INACTIVE` (dinonaktifkan admin) tidak boleh bisa masuk.
- Peran dan status akun bisa berubah kapan saja oleh admin. Jika sistem hanya percaya isi token, akun yang baru dinonaktifkan masih bisa bertindak sampai tokennya kedaluwarsa.
- Halaman login adalah sasaran umum tebak password, sehingga perlu pembatasan percobaan dan pesan galat yang tidak membocorkan informasi.

## 4. Tujuan

| ID | Tujuan | Ukuran berhasil |
|---|---|---|
| G-1 | Hanya akun `ACTIVE` yang bisa masuk | 100% percobaan login akun `PENDING` atau `INACTIVE` ditolak |
| G-2 | Akses sesuai peran | 100% endpoint terlindungi menolak permintaan tanpa token (401) dan dengan peran yang tidak sesuai (403) |
| G-3 | Perubahan peran dan status langsung berlaku | Akun yang dinonaktifkan atau diubah perannya ditolak pada permintaan berikutnya, tanpa menunggu token kedaluwarsa |
| G-4 | Tidak membocorkan informasi akun | Respons login untuk akun tidak ada dan password salah identik |
| G-5 | Tebak password dibatasi | Lebih dari 5 kegagalan per 15 menit untuk satu identitas ditolak sementara |
| G-6 | Login cepat | Respons login ≤ 500 ms p95 |

## 5. Scope

**Dikerjakan**
- Halaman `/login` dan endpoint login dengan NIM atau email.
- Penerbitan dan pemeriksaan token JWT, pemeriksaan status akun pada setiap permintaan.
- Penjaga akses berdasarkan peran (`RolesGuard`) untuk seluruh endpoint.
- `GET /auth/me`, logout, pengalihan halaman sesuai peran, penanganan sesi kedaluwarsa.
- Penyimpanan sesi di cookie `httpOnly` lewat Next.js dan penerusan permintaan ke API.
- Pembatasan percobaan login.

**Ditunda**
- Refresh token, "ingat saya", dan daftar sesi aktif.
- Pencabutan token di server saat logout (sesi hanya hilang di browser; token berhenti berlaku saat kedaluwarsa atau saat akun dinonaktifkan).
- Autentikasi dua langkah.

**Tidak dikerjakan**
- Login lewat akun kampus (SSO), Google, atau media sosial.
- Ubah password saat sudah login (perubahan password lewat F-17 Lupa password).
- Manajemen profil.

## 6. Pengguna dan Hak Akses

Pengguna: semua pengguna sistem (anggota, petugas, admin) dan calon pengguna yang belum login.

**Matriks akses endpoint** (berlaku untuk seluruh PRD; tiap endpoint menuliskan perannya secara eksplisit)

| Kelompok endpoint | Tanpa login | `MEMBER` | `STAFF` | `ADMIN` |
|---|---|---|---|---|
| `/auth/register`, `/auth/verify-email`, `/auth/resend-verification`, `/auth/login`, `/auth/forgot-password`, `/auth/reset-password` | Ya | - | - | - |
| `GET /books`, `GET /books/:id`, `GET /books/categories` | Ya | Ya | Ya | Ya |
| `/auth/me`, `GET /copies/:code`, `/loans/borrow`, `/loans/me*`, `/loans/:id/renew`, `/fines/me`, `/reservations*` | Tidak | Ya | Ya | Ya |
| `GET /loans`, `POST /loans/return`, `POST /loans/:id/mark-lost`, `GET /fines`, `POST /fines/:id/pay`, `/admin/books*` (kecuali hapus), `/admin/copies*`, `/admin/dashboard*` | Tidak | Tidak | Ya | Ya |
| `POST /admin/books/:id/hide`, `POST /admin/books/:id/restore`, `/admin/users*` | Tidak | Tidak | Tidak | Ya |

Petugas dan admin boleh juga meminjam buku seperti anggota. Tidak ada pengecualian "superadmin": admin tidak otomatis lolos endpoint, perannya harus tercantum.

## 7. User Story

- **US-1** Sebagai anggota, saya ingin masuk dengan NIM atau email dan password, supaya bisa meminjam buku.
- **US-2** Sebagai petugas atau admin, saya ingin masuk dengan email, supaya bisa mengelola perpustakaan.
- **US-3** Sebagai calon anggota yang belum memverifikasi email, saya ingin diberi tahu alasannya dan cara mengirim ulang link, supaya tidak bingung kenapa tidak bisa masuk.
- **US-4** Sebagai admin, saya ingin akun yang saya nonaktifkan langsung tidak bisa dipakai, supaya penyalahgunaan segera berhenti.
- **US-5** Sebagai pengguna, saya ingin sesi berakhir sendiri dan bisa keluar kapan saja, supaya akun aman di perangkat bersama.
- **US-6** Sebagai pengelola sistem, saya ingin anggota tidak bisa membuka fitur petugas, supaya data dan operasi sensitif aman.
- **US-7** Sebagai pengguna, saya ingin pesan galat login jelas tetapi tidak membocorkan apakah akun saya ada.

## 8. Kebutuhan Fungsional

| ID | Kebutuhan | Story |
|---|---|---|
| FR-1 | Halaman `/login` menampilkan kolom "NIM atau email", password (dengan tombol tampilkan/sembunyikan), tombol Masuk, serta tautan Daftar dan Lupa password | US-1, US-2 |
| FR-2 | Identitas dirapikan (spasi di tepi dibuang, huruf kecil). Jika berisi tepat 7 angka, dicari sebagai NIM; jika berisi `@`, dicari sebagai email; selain itu ditolak 400 | US-1 |
| FR-3 | Password dibandingkan dengan hash bcrypt. Jika akun tidak ditemukan, sistem tetap menjalankan satu perbandingan hash palsu agar waktu respons tidak membedakan | US-7 |
| FR-4 | Kredensial salah (akun tidak ada atau password salah) menghasilkan 401 dengan pesan yang sama: "NIM/email atau password salah" | US-7 |
| FR-5 | Jika password benar tetapi status `PENDING`, hasilnya 403 `ACCOUNT_NOT_VERIFIED`; halaman menampilkan pesan dan tombol "Kirim ulang link verifikasi" (memakai endpoint F-01) | US-3 |
| FR-6 | Jika password benar tetapi status `INACTIVE`, hasilnya 403 `ACCOUNT_INACTIVE` dengan pesan "Akun dinonaktifkan, hubungi petugas perpustakaan" | US-4 |
| FR-7 | Login berhasil mengembalikan 200 berisi token akses, masa berlaku, dan profil ringkas (id, nama, NIM, email, peran) | US-1, US-2 |
| FR-8 | Token berisi id pengguna (`sub`) dan peran, berlaku 8 jam. Pada setiap permintaan terlindungi, server memeriksa tanda tangan, masa berlaku, lalu memuat akun dari database untuk memastikan status masih `ACTIVE` dan memakai peran terbaru dari database | US-4, US-6 |
| FR-9 | `GET /auth/me` mengembalikan profil ringkas pengguna yang sedang login | US-1 |
| FR-10 | Setiap endpoint terlindungi menyatakan peran yang diizinkan. Tanpa token atau token tidak valid: 401. Peran tidak sesuai: 403 | US-6 |
| FR-11 | Aplikasi web menyimpan token di cookie `httpOnly` yang diatur oleh Next.js (bukan JavaScript halaman). Semua panggilan dari browser ke API lewat Next.js (`/api/...`), yang menambahkan header `Authorization: Bearer` | US-5 |
| FR-12 | Halaman yang butuh login dijaga middleware Next.js; pengguna tanpa sesi dialihkan ke `/login?next=<halaman tujuan>` | US-5 |
| FR-13 | Setelah login, `MEMBER` diarahkan ke halaman tujuan (`next`) atau `/books`; `STAFF` dan `ADMIN` ke `/admin/dashboard` | US-1, US-2 |
| FR-14 | Tombol Keluar menghapus cookie sesi dan mengarahkan ke `/login` | US-5 |
| FR-15 | Jika API membalas 401 (token kedaluwarsa atau akun dinonaktifkan), web menghapus cookie dan mengarahkan ke `/login` dengan pesan "Sesi berakhir, silakan masuk lagi" | US-5 |
| FR-16 | Menu navigasi menyesuaikan peran: anggota tidak melihat menu admin; petugas melihat menu operasional; hanya admin melihat menu Kelola Akun. Menyembunyikan menu bukan pengganti pemeriksaan di server | US-6 |
| FR-17 | Percobaan login dibatasi: maksimal 10 permintaan per menit per IP dan 5 kegagalan per 15 menit per identitas; selebihnya ditolak 429 | US-7 |
| FR-18 | Semua pesan galat berbahasa Indonesia | US-7 |

## 9. Aturan Bisnis

| ID | Aturan |
|---|---|
| BR-1 | Satu akun dapat masuk dengan NIM atau email; keduanya menunjuk akun yang sama. Petugas dan admin tidak punya NIM sehingga masuk dengan email |
| BR-2 | Urutan pemeriksaan: identitas dan password dulu, status akun sesudahnya. Status akun tidak diungkap kepada orang yang tidak mengetahui password-nya |
| BR-3 | Hanya akun `ACTIVE` yang boleh masuk dan memakai endpoint terlindungi |
| BR-4 | Token berupa JWT yang ditandatangani dengan rahasia dari konfigurasi `JWT_SECRET` (minimal 32 karakter), masa berlaku dari `JWT_EXPIRES_IN` (nilai awal 8 jam). Isi token minimal: `sub`, `role`, `iat`, `exp` |
| BR-5 | Peran dan status yang dipakai untuk keputusan akses selalu yang terbaru di database, bukan yang tertulis di token |
| BR-6 | Token yang diterbitkan sebelum `passwordChangedAt` akun ditolak (dipakai oleh F-17 agar sesi lama mati setelah password diganti) |
| BR-7 | Tidak ada pengecualian superadmin; setiap endpoint mencantumkan peran yang diizinkan secara eksplisit sesuai matriks bagian 6 |
| BR-8 | Cookie sesi: `httpOnly`, `SameSite=Lax`, `Secure` di produksi, `Path=/`, `Max-Age` sama dengan masa berlaku token |
| BR-9 | Token tidak pernah ditulis ke log, tidak ditaruh di URL, dan tidak disimpan di `localStorage` |

## 10. Alur

```mermaid
flowchart TD
  A["Pengguna membuka /login"] --> B["Isi NIM atau email dan password"]
  B --> C{"Format identitas valid?"}
  C -- tidak --> C1["Galat format, tanpa menghubungi database"]
  C -- ya --> D{"Dibatasi laju?"}
  D -- ya --> D1["429, coba lagi nanti"]
  D -- tidak --> E{"Akun ada dan password cocok?"}
  E -- tidak --> E1["401, pesan umum"]
  E -- ya --> F{"Status akun?"}
  F -- PENDING --> F1["403, tawarkan kirim ulang link verifikasi"]
  F -- INACTIVE --> F2["403, hubungi petugas"]
  F -- ACTIVE --> G["Terbitkan token, simpan di cookie httpOnly"]
  G --> H{"Peran?"}
  H -- MEMBER --> I["Ke /books atau halaman tujuan"]
  H -- "STAFF / ADMIN" --> J["Ke /admin/dashboard"]
```

**Arsitektur sesi**

```
Browser --cookie httpOnly--> Next.js (/api/...) --Authorization: Bearer--> NestJS
```

Browser tidak pernah memegang token yang bisa dibaca JavaScript. Next.js membaca cookie lalu menambahkan header ke permintaan API.

## 11. Data dan API

Tabel yang dipakai: `User` (lihat PRD-001), ditambah satu kolom: `passwordChangedAt DateTime?` (diisi oleh F-17; sampai terisi, tidak membatasi token).

| Method | Path | Isi | Akses |
|---|---|---|---|
| POST | `/auth/login` | Masuk | Publik |
| GET | `/auth/me` | Profil ringkas | Semua peran |

**`POST /auth/login`**

Permintaan:
```json
{ "identifier": "2412005", "password": "buku12345" }
```
Respons `200`:
```json
{
  "accessToken": "<jwt>",
  "expiresIn": 28800,
  "user": { "id": "b1c2...", "name": "Rina Aulia",
            "email": "2412005@students.universitasmulia.ac.id", "role": "MEMBER" }
}
```
Galat: `400 VALIDATION_FAILED`, `401 INVALID_CREDENTIALS`, `403 ACCOUNT_NOT_VERIFIED`, `403 ACCOUNT_INACTIVE`, `429 RATE_LIMITED`.

**`GET /auth/me`** → `200` `{ id, name, email, role }`; `401` tanpa token. NIM dan status tidak ikut dikirim karena tidak dipakai halaman mana pun.

**Route di Next.js (bukan endpoint API)**

| Route | Fungsi |
|---|---|
| `POST /api/session/login` | Memanggil `/auth/login`, lalu mengatur cookie sesi |
| `POST /api/session/logout` | Menghapus cookie sesi |
| `/api/<path>` | Meneruskan ke API dengan header `Authorization` dari cookie; membalas 401 jika cookie tidak ada |

Konfigurasi: `JWT_SECRET`, `JWT_EXPIRES_IN`, `API_BASE_URL` (dipakai Next.js untuk menjangkau NestJS).

## 12. Tampilan

**`/login`**
- Kolom: NIM atau email, password (tombol tampilkan/sembunyikan). Tombol Masuk dinonaktifkan selama permintaan berjalan.
- Tautan: "Belum punya akun? Daftar" dan "Lupa password?".
- Pesan galat umum di atas form; pesan khusus untuk akun belum terverifikasi berisi tombol "Kirim ulang link verifikasi".
- Pesan informasi dari pengalihan, misalnya "Sesi berakhir, silakan masuk lagi", "Password berhasil diganti", atau "Akun sudah aktif".

**Header aplikasi (setelah login)**
- Nama pengguna, tombol Keluar.
- Menu anggota: Katalog, Pindai, Pinjaman Saya, Reservasi Saya.
- Menu petugas (tambahan): Pengembalian, Pinjaman, Denda, Koleksi, Dashboard.
- Menu admin (tambahan): Kelola Akun.

**Halaman 401/403:** halaman "Akses ditolak" berisi penjelasan singkat dan tautan kembali ke beranda sesuai peran.

## 13. Kasus Tidak Normal

| Kasus | Perilaku |
|---|---|
| Identitas kosong atau bukan 7 angka dan bukan email | 400 pada kolom identitas |
| Akun tidak ada | 401 pesan umum, waktu respons setara akun yang ada |
| Password salah | 401 pesan umum |
| Password benar, akun `PENDING` | 403 `ACCOUNT_NOT_VERIFIED` dan tombol kirim ulang |
| Password benar, akun `INACTIVE` | 403 `ACCOUNT_INACTIVE` |
| Lebih dari 5 kegagalan per 15 menit untuk satu identitas | 429, bahkan jika kemudian password benar, sampai jendela waktu habis |
| Token kedaluwarsa | 401; web menghapus cookie dan mengarahkan ke login |
| Token dimodifikasi atau tanda tangan salah | 401 |
| Akun dinonaktifkan saat sesi masih berjalan | Permintaan berikutnya 401 (FR-8) |
| Peran diturunkan saat sesi berjalan | Permintaan berikutnya ke fitur petugas 403 |
| Token diterbitkan sebelum `passwordChangedAt` | 401 |
| Membuka halaman admin sebagai anggota | Halaman "Akses ditolak"; panggilan API 403 |
| Membuka `/login` saat sudah login | Dialihkan ke halaman sesuai peran |
| Cookie dihapus manual | Dianggap belum login |
| `next` berisi alamat luar situs | Diabaikan; hanya jalur internal yang diterima |
| API tidak dapat dijangkau | Pesan "Layanan tidak tersedia, coba lagi" dengan kode 502/503 dari proxy |

## 14. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan | Target |
|---|---|---|---|
| NFR-1 | Performa | Waktu respons `POST /auth/login` | ≤ 500 ms p95 |
| NFR-2 | Performa | Overhead pemeriksaan token dan status akun per permintaan | ≤ 20 ms rata-rata (satu kueri ber-indeks per permintaan) |
| NFR-3 | Keamanan | Password diperiksa dengan bcrypt; token tidak masuk log, URL, atau `localStorage` | 0 kejadian |
| NFR-4 | Keamanan | Pembatasan laju login (FR-17) | Kelebihan permintaan ditolak 429 |
| NFR-5 | Keamanan | Cookie sesi `httpOnly`, `SameSite=Lax`, `Secure` di produksi | Terverifikasi pada respons login |
| NFR-6 | Konsistensi | Perubahan peran atau status admin berlaku pada permintaan berikutnya | Tidak ada jeda |
| NFR-7 | Keandalan | Gagal menjangkau API tidak menampilkan layar kosong | Ada pesan dan tombol coba lagi |
| NFR-8 | Aksesibilitas | Form login dapat dipakai dengan keyboard dan pembaca layar, layar 360 px ke atas | Lolos pemeriksaan manual |
| NFR-9 | Infrastruktur | Tidak menambah layanan | 0 layanan baru |

## 15. Keamanan dan Privasi

| Ancaman | Penanganan |
|---|---|
| Menebak password | Pembatasan laju per IP dan per identitas (FR-17) |
| Membongkar akun yang terdaftar | Pesan dan waktu respons sama untuk akun tidak ada dan password salah (FR-3, FR-4, BR-2) |
| Mencuri token lewat skrip (XSS) | Token di cookie `httpOnly`, bukan di `localStorage` (BR-8, BR-9) |
| Serangan CSRF pada cookie sesi | `SameSite=Lax`; permintaan perubahan data hanya lewat `POST`/`PATCH`/`DELETE` berformat JSON; proxy memeriksa `Origin` sama dengan alamat aplikasi |
| Memakai token akun yang sudah dinonaktifkan | Status akun diperiksa di database pada setiap permintaan (FR-8) |
| Menaikkan peran lewat isi token | Peran dari database yang dipakai (BR-5), token ditandatangani |
| Mengalihkan pengguna ke situs jahat lewat `next` | Hanya jalur internal yang diterima |
| Rahasia JWT bocor atau lemah | Disimpan di variabel lingkungan, minimal 32 karakter, tidak di-commit |

**Privasi:** data yang diproses: NIM, email, nama, peran. Log hanya mencatat id akun dan hasil, tanpa password, token, atau email lengkap.

## 16. Pemantauan dan Logging

| Kejadian | Isi log |
|---|---|
| Login berhasil | ID akun, waktu |
| Login gagal | Alasan (`INVALID_CREDENTIALS`, `ACCOUNT_NOT_VERIFIED`, `ACCOUNT_INACTIVE`, `RATE_LIMITED`), IP, tanpa identitas lengkap |
| Akses ditolak | Endpoint, peran, kode 401/403 |

Diperhatikan setelah rilis: lonjakan `INVALID_CREDENTIALS` dari satu IP (tebak password) dan lonjakan 403 (kesalahan konfigurasi peran). Tidak ada alert baru pada rilis ini.

## 17. Strategi Pengujian dan Test Case

| Tingkat | Cakupan |
|---|---|
| Unit backend | Penentuan jenis identitas, perbandingan password, urutan pemeriksaan status, penerbitan dan pemeriksaan token, `RolesGuard` |
| Integrasi API | Login semua status akun, akses endpoint per peran, pembatasan laju |
| Unit frontend | Form login, pesan galat, pengalihan per peran, middleware |
| Manual | Alur login dan logout di HP, perubahan peran saat sesi berjalan |

| ID | Skenario | Hasil yang diharapkan | AC |
|---|---|---|---|
| TC-1 | Login anggota dengan NIM dan password benar | 200; cookie `httpOnly` terpasang; diarahkan ke `/books` | AC-1, AC-12 |
| TC-2 | Login anggota dengan email dan password benar | 200; sama dengan TC-1 | AC-1 |
| TC-3 | Login petugas dan admin dengan email | 200; diarahkan ke `/admin/dashboard` | AC-2 |
| TC-4 | Identitas format salah (6 angka, teks bebas) | 400 | AC-3 |
| TC-5 | Akun tidak ada vs password salah | 401 dengan pesan identik | AC-4 |
| TC-6 | Ukur waktu respons akun tidak ada vs password salah | Selisih tidak bermakna | AC-5 |
| TC-7 | Password benar, akun `PENDING` | 403 `ACCOUNT_NOT_VERIFIED` dan tombol kirim ulang | AC-6 |
| TC-8 | Password salah, akun `PENDING` | 401 pesan umum (status tidak diungkap) | AC-7 |
| TC-9 | Password benar, akun `INACTIVE` | 403 `ACCOUNT_INACTIVE` | AC-8 |
| TC-10 | Panggil endpoint terlindungi tanpa token | 401 | AC-9 |
| TC-11 | Anggota memanggil endpoint petugas, petugas memanggil endpoint admin | 403 | AC-10 |
| TC-12 | Admin menonaktifkan akun saat sesinya aktif | Permintaan berikutnya 401 | AC-11 |
| TC-13 | Admin menurunkan peran petugas saat sesinya aktif | Permintaan fitur petugas berikutnya 403 | AC-11 |
| TC-14 | Periksa cookie dan penyimpanan browser | Cookie `httpOnly`; tidak ada token di `localStorage` atau URL | AC-12 |
| TC-15 | Ubah satu karakter pada token | 401 | AC-13 |
| TC-16 | Token kedaluwarsa | 401; web mengarahkan ke login dengan pesan sesi berakhir | AC-14 |
| TC-17 | Enam kegagalan berturut-turut untuk satu identitas | Percobaan keenam 429 | AC-15 |
| TC-18 | 11 permintaan login per menit dari satu IP | Permintaan ke-11 429 | AC-15 |
| TC-19 | Buka halaman terlindungi tanpa login | Dialihkan ke `/login?next=...`; setelah login kembali ke halaman itu | AC-16 |
| TC-20 | `next` berisi alamat luar situs | Diabaikan | AC-17 |
| TC-21 | Menu untuk tiap peran | Sesuai FR-16 | AC-18 |
| TC-22 | Keluar | Cookie terhapus; halaman terlindungi tidak bisa dibuka | AC-19 |
| TC-23 | Token diterbitkan sebelum `passwordChangedAt` | 401 | AC-20 |
| TC-24 | Buka `/login` saat sudah login | Dialihkan sesuai peran | AC-21 |
| TC-25 | Periksa log setelah login berhasil dan gagal | Tidak memuat password, token, atau email lengkap | AC-22 |
| TC-26 | Ukur waktu respons login | ≤ 500 ms p95 | AC-23 |

## 18. Acceptance Criteria

| ID | Kriteria | Kebutuhan |
|---|---|---|
| AC-1 | Anggota `ACTIVE` bisa masuk dengan NIM maupun email | FR-2, FR-7, BR-1 |
| AC-2 | Petugas dan admin bisa masuk dengan email dan diarahkan ke dashboard | FR-13 |
| AC-3 | Identitas berformat salah ditolak 400 tanpa mengakses database | FR-2 |
| AC-4 | Akun tidak ada dan password salah menghasilkan 401 dengan pesan sama | FR-4, G-4 |
| AC-5 | Waktu respons akun tidak ada dan password salah setara | FR-3 |
| AC-6 | Akun `PENDING` dengan password benar mendapat 403 dan tombol kirim ulang | FR-5, G-1 |
| AC-7 | Akun `PENDING` dengan password salah mendapat 401 umum | BR-2 |
| AC-8 | Akun `INACTIVE` ditolak 403 | FR-6, G-1 |
| AC-9 | Endpoint terlindungi menolak permintaan tanpa token dengan 401 | FR-10, G-2 |
| AC-10 | Endpoint menolak peran yang tidak diizinkan dengan 403 | FR-10, BR-7 |
| AC-11 | Penonaktifan atau perubahan peran berlaku pada permintaan berikutnya | FR-8, BR-5, G-3 |
| AC-12 | Token hanya ada di cookie `httpOnly` | FR-11, BR-8, BR-9 |
| AC-13 | Token yang dimodifikasi ditolak | FR-8, BR-4 |
| AC-14 | Token kedaluwarsa memicu pengalihan ke login dengan pesan | FR-15 |
| AC-15 | Percobaan login berlebih ditolak 429 | FR-17, G-5 |
| AC-16 | Halaman terlindungi mengalihkan ke login lalu kembali setelah masuk | FR-12 |
| AC-17 | Parameter `next` ke situs luar diabaikan | FR-12 |
| AC-18 | Menu sesuai peran | FR-16 |
| AC-19 | Keluar menghapus sesi | FR-14 |
| AC-20 | Token lama sebelum `passwordChangedAt` ditolak | BR-6 |
| AC-21 | Pengguna yang sudah login tidak melihat halaman login | FR-13 |
| AC-22 | Log tidak memuat data sensitif | NFR-3, BR-9 |
| AC-23 | Waktu respons login ≤ 500 ms p95 | NFR-1, G-6 |

## 19. Definition of Done

- [ ] Semua FR dan NFR terpenuhi, semua AC lolos.
- [ ] Test unit, integrasi, dan frontend lolos.
- [ ] Uji manual TC-1 sampai TC-26 dicatat hasilnya.
- [ ] Seluruh endpoint di semua PRD sudah memakai `@Roles()` sesuai matriks bagian 6.
- [ ] Endpoint terdokumentasi di Swagger.
- [ ] Akun admin awal dibuat lewat `prisma db seed`.

## 20. Dependensi dan Asumsi

**Dependensi**
- F-01 membuat akun dan status; F-16 mengubah peran dan status; F-17 mengisi `passwordChangedAt`.
- Variabel lingkungan `JWT_SECRET`, `JWT_EXPIRES_IN`, `API_BASE_URL`.
- Next.js dan NestJS dijalankan pada domain yang sama atau Next.js dapat menjangkau API dari server.

**Asumsi**
- Satu perangkat memakai satu sesi pada satu waktu; tidak ada kebutuhan daftar sesi.
- Pembatasan laju tersimpan di memori aplikasi dan hilang saat aplikasi dimulai ulang; cukup untuk skala tugas ini.
- Satu instans server API; jika nanti lebih dari satu, penyimpanan pembatasan laju perlu dipindah ke penyimpanan bersama.

## 21. Risiko dan Rilis

| Risiko | Penanganan |
|---|---|
| Token yang tercuri tetap berlaku sampai kedaluwarsa | Masa berlaku 8 jam, cookie `httpOnly`, status akun dicek tiap permintaan |
| Kueri akun di setiap permintaan memperlambat API | Kueri ber-indeks pada primary key; ukur pada NFR-2 |
| Pengguna mengira logout mencabut token | Dicatat sebagai batasan; token yang sudah keluar dari browser tidak dipakai lagi |
| Pembatasan di memori terhapus saat restart | Diterima untuk skala tugas ini |

**Rilis:** satu tahap, bersama F-01. Rollback mengembalikan versi sebelumnya; tidak ada data yang perlu dibalik selain kolom `passwordChangedAt`.

## 22. Keputusan dan Pertanyaan Terbuka

**Keputusan**

| ID | Soal | Keputusan |
|---|---|---|
| K-1 | Tempat penyimpanan sesi di web | Cookie `httpOnly` lewat Next.js, bukan `localStorage` |
| K-2 | Cara browser memanggil API | Lewat proxy `/api/...` di Next.js |
| K-3 | Masa berlaku sesi | 8 jam, tanpa refresh token |
| K-4 | Sumber peran dan status | Database pada setiap permintaan |
| K-5 | Pencabutan token saat logout | Tidak dilakukan di server (ditunda) |
| K-6 | Pembatasan percobaan | 5 kegagalan per 15 menit per identitas dan 10 per menit per IP |
| K-7 | Status akun diungkap | Hanya setelah password benar |

Tidak ada pertanyaan terbuka.