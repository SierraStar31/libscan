# PRD-001 — Registrasi dan Verifikasi Email Anggota

## 1. Informasi Dokumen

| Item | Isi |
|---|---|
| ID | PRD-001 |
| Versi | 0.1 |
| Status | Draf, menunggu pemeriksaan |
| Tanggal | 2026-12-14 |
| Penanggung jawab | [isi nama penanggung jawab] |
| Fitur | F-01 Registrasi dan verifikasi email |
| Proses terkait | P-01 Registrasi dan Verifikasi Akun (BPMN P-01, dan P-00 untuk gambaran makro) |
| Modul | Autentikasi (`auth`) |
| Aplikasi | `perpustakaan-api` (NestJS + Prisma), `perpustakaan-web` (Next.js) |
| Fitur terkait | F-02 Login, F-16 Kelola akun dan peran, F-17 Lupa password (memakai tabel token yang sama) |

## 2. Ringkasan

Mahasiswa mendaftar sendiri dengan NIM, email kampus, nama, dan password, tanpa perlu datang ke perpustakaan. Sistem membuat akun berstatus `PENDING`, lalu mengirim link verifikasi ke email kampus. Akun menjadi `ACTIVE` dan boleh meminjam setelah link itu diklik. Karena email kampus berbentuk `NIM@students.universitasmulia.ac.id` dan hanya pemiliknya yang bisa membuka kotak masuknya, verifikasi ini sekaligus membuktikan bahwa NIM yang didaftarkan memang milik si pendaftar.

## 3. Latar Belakang dan Masalah

- Peminjaman dan denda dicatat atas nama akun. Jika orang bisa mendaftar dengan NIM milik orang lain, denda dan riwayat pinjaman tercatat atas nama yang salah.
- Verifikasi manual (mahasiswa menunjukkan KTM ke petugas) membuat pendaftaran tidak benar-benar mandiri dan menambah beban petugas.
- Kampus sudah memberi tiap mahasiswa email resmi yang formatnya diturunkan dari NIM, sehingga email itu bisa dipakai sebagai bukti identitas tanpa data tambahan dan tanpa campur tangan petugas.
- Pendaftaran yang tidak dibatasi bisa disalahgunakan: mengirim email massal ke alamat orang lain, mendaftarkan akun palsu, atau mencoba membuat akun berperan petugas atau admin.

## 4. Tujuan

| ID | Tujuan | Ukuran berhasil |
|---|---|---|
| G-1 | Pendaftaran mandiri tanpa petugas | Anggota menjadi aktif tanpa satu pun langkah manual petugas |
| G-2 | Identitas terbukti | 100% akun anggota berstatus `ACTIVE` memiliki `emailVerifiedAt` terisi |
| G-3 | Tidak ada identitas ganda | 0 pasangan akun dengan NIM sama atau email sama (dijaga indeks unik database) |
| G-4 | NIM konsisten dengan email | 100% pendaftaran dengan NIM yang tidak sama dengan bagian depan email ditolak |
| G-5 | Peran tidak bisa dinaikkan sendiri | 100% akun dari pendaftaran publik berperan `MEMBER`, apa pun isi permintaannya |
| G-6 | Verifikasi cepat | Email verifikasi terkirim ≤ 30 detik setelah pendaftaran pada kondisi SMTP normal |

## 5. Scope

**Dikerjakan**
- Halaman pendaftaran (`/register`) dengan validasi di browser dan di server.
- Pembuatan akun anggota berstatus `PENDING` dan penyimpanan password dalam bentuk hash.
- Pembuatan token verifikasi dan pengiriman link lewat email.
- Halaman verifikasi (`/verify`) beserta penanganan token tidak valid, kedaluwarsa, dan sudah dipakai.
- Kirim ulang link verifikasi, dengan pembatasan frekuensi.
- Pendaftaran ulang untuk akun yang masih `PENDING`.
- Pembatasan laju (rate limit) pada endpoint pendaftaran, verifikasi, dan kirim ulang.

**Ditunda**
- Pembersihan otomatis akun `PENDING` yang tidak pernah diverifikasi (lihat BR-11).
- Mengganti email atau NIM setelah akun dibuat.
- Captcha. Pembatasan laju dianggap cukup untuk rilis pertama.

**Tidak dikerjakan**
- Pembuatan akun petugas dan admin (dikerjakan lewat F-16).
- Login lewat akun kampus atau SSO.
- Verifikasi lewat SMS, WhatsApp, atau unggah KTM.
- Pencocokan NIM dengan data resmi kampus (tidak ada sumber datanya).
- Pendaftaran untuk non-mahasiswa (dosen dan tamu).
- Pengiriman email pengingat atau promosi.

## 6. Pengguna dan Hak Akses

Pengguna: **calon anggota** (belum punya akun, belum login) dan **Sistem**. Petugas dan admin tidak berperan di fitur ini. Admin hanya berperan jika perlu menonaktifkan akun lewat F-16.

| Halaman atau endpoint | Akses |
|---|---|
| `/register`, `/verify` | Publik, tanpa login |
| `POST /auth/register` | Publik, dengan pembatasan laju |
| `POST /auth/verify-email` | Publik, dengan pembatasan laju |
| `POST /auth/resend-verification` | Publik, dengan pembatasan laju dan batas per email |

Tidak ada role atau permission baru. Peran akun hasil pendaftaran selalu `MEMBER`.

## 7. User Story

- **US-1** Sebagai calon anggota, saya ingin mendaftar sendiri dengan NIM dan email kampus, supaya tidak perlu datang ke perpustakaan.
- **US-2** Sebagai calon anggota, saya ingin menerima link verifikasi di email kampus, supaya akun saya aktif dan terbukti milik saya.
- **US-3** Sebagai calon anggota, saya ingin diberi tahu dengan jelas kolom mana yang salah dan kenapa, supaya saya bisa memperbaikinya sendiri.
- **US-4** Sebagai calon anggota, saya ingin meminta link baru jika email tidak sampai atau link sudah kedaluwarsa, supaya saya tidak terkunci.
- **US-5** Sebagai calon anggota yang belum sempat memverifikasi, saya ingin bisa mendaftar ulang dengan NIM yang sama, supaya NIM saya tidak "terpakai" oleh pendaftaran yang tidak selesai.
- **US-6** Sebagai petugas perpustakaan, saya ingin hanya mahasiswa yang terbukti memiliki email kampus yang bisa meminjam, supaya denda tidak tercatat atas nama orang yang salah.
- **US-7** Sebagai pengelola sistem, saya ingin pendaftaran publik tidak bisa menghasilkan akun petugas atau admin, supaya akses tidak bisa dinaikkan sendiri.

## 8. Kebutuhan Fungsional

| ID | Kebutuhan | Story |
|---|---|---|
| FR-1 | Halaman `/register` menampilkan form dengan kolom: NIM, email kampus, nama lengkap, password, dan konfirmasi password | US-1 |
| FR-2 | NIM divalidasi: tepat 7 karakter, semuanya angka | US-3 |
| FR-3 | Email divalidasi: berakhiran domain kampus (dari konfigurasi) dan bagian sebelum `@` sama persis dengan NIM | US-3, US-6 |
| FR-4 | Sebelum divalidasi, semua masukan dirapikan: spasi di awal dan akhir dibuang, email diubah menjadi huruf kecil | US-3 |
| FR-5 | Nama divalidasi: 3 sampai 100 karakter; hanya huruf, spasi, titik, apostrof, dan tanda hubung | US-3 |
| FR-6 | Password divalidasi: 8 sampai 64 karakter, minimal satu huruf dan satu angka. Konfirmasi password harus sama (diperiksa di browser) | US-3 |
| FR-7 | Pendaftaran yang valid membuat akun dengan peran `MEMBER` dan status `PENDING`; password disimpan sebagai hash bcrypt | US-1 |
| FR-8 | Permintaan yang membawa kolom di luar yang diizinkan (misalnya `role`, `status`) ditolak dengan 400, dan tidak ada akun yang dibuat | US-7 |
| FR-9 | Sistem membuat token verifikasi acak bertipe `VERIFY_EMAIL`; yang disimpan hanya hash token, berlaku 24 jam. Token verifikasi lama milik akun yang sama dicabut | US-2 |
| FR-10 | Setelah transaksi database selesai, sistem mengirim email berisi link verifikasi ke email kampus, dalam bahasa Indonesia, dengan masa berlaku link tertulis di isi email | US-2 |
| FR-11 | Setelah pendaftaran berhasil, halaman menampilkan keadaan "Cek email kampusmu" berisi alamat email tujuan, petunjuk, dan tombol kirim ulang | US-2 |
| FR-12 | Pendaftaran dengan NIM atau email yang sudah dimiliki akun berstatus `ACTIVE` atau `INACTIVE` ditolak dengan 409 dan pesan yang menunjuk ke halaman masuk (atau ke petugas untuk akun nonaktif) | US-3 |
| FR-13 | Pendaftaran dengan NIM yang akunnya masih `PENDING` tidak membuat akun kedua: nama dan password hash diperbarui, token lama dicabut, dan link baru dikirim | US-5 |
| FR-14 | Halaman `/verify` membaca token dari URL lalu memanggil `POST /auth/verify-email`; link tidak mengubah data sebelum halaman memanggil API | US-2 |
| FR-15 | Token yang valid mengubah status akun menjadi `ACTIVE`, mengisi `emailVerifiedAt`, dan menandai token sebagai terpakai, dalam satu transaksi | US-2 |
| FR-16 | Token tidak dikenal, kedaluwarsa, atau sudah dipakai ditolak dengan kode galat yang berbeda-beda dan pesan yang jelas; untuk kedaluwarsa, halaman menawarkan kirim ulang | US-4 |
| FR-17 | Jika token sudah dipakai tetapi akunnya sudah `ACTIVE`, halaman menampilkan "Akun sudah aktif" dengan tombol Masuk, bukan galat | US-2 |
| FR-18 | `POST /auth/resend-verification` membuat token baru untuk akun `PENDING` dan mengirim email. Respons selalu sama, baik email terdaftar, belum terdaftar, maupun sudah aktif | US-4 |
| FR-19 | Kirim ulang dibatasi: maksimal 3 token verifikasi per akun dalam 1 jam dan jeda minimal 60 detik antar permintaan; selebihnya ditolak dengan 429 | US-4 |
| FR-20 | Jika pengiriman email gagal, akun dan token tetap tersimpan; respons memberi tanda `emailSent: false` dan halaman menampilkan pesan serta tombol kirim ulang | US-4 |
| FR-21 | Setelah verifikasi berhasil, pengguna diarahkan ke halaman masuk dan tidak otomatis login | US-2 |
| FR-22 | Semua pesan galat berbahasa Indonesia dan ditampilkan per kolom (galat form) atau sebagai pesan umum (galat token dan jaringan) | US-3 |

## 9. Aturan Bisnis

Aturan di bawah memerinci aturan BR-15 pada dokumen Business Process.

| ID | Aturan |
|---|---|
| BR-1 | Format NIM: 7 digit, yaitu 2 digit tahun masuk, 1 digit fakultas, 1 digit program studi, dan 3 digit nomor urut. Sistem hanya memeriksa "7 digit angka"; arti tiap bagian tidak divalidasi karena tidak ada data acuannya |
| BR-2 | Email anggota harus berbentuk `{NIM}@{domain kampus}`. Domain disimpan di konfigurasi (`ALLOWED_EMAIL_DOMAIN`, nilai awal `students.universitasmulia.ac.id`) dan tidak ditulis langsung di kode |
| BR-3 | Satu NIM hanya boleh punya satu akun dan satu email hanya boleh punya satu akun; keduanya dijaga indeks unik di database |
| BR-4 | Akun dari pendaftaran publik selalu `MEMBER` dan `PENDING`. Akun `PENDING` menjadi `ACTIVE` hanya lewat token yang valid. Akun `INACTIVE` tidak bisa diaktifkan lewat token; hanya admin yang bisa mengubahnya |
| BR-5 | Token berupa 32 byte acak dari generator kriptografis. Yang disimpan di database hanya hash SHA-256-nya. Token berlaku 24 jam dan hanya bisa dipakai sekali |
| BR-6 | Sebuah akun hanya punya satu token `VERIFY_EMAIL` yang aktif; membuat token baru mencabut yang lama |
| BR-7 | Batas kirim ulang: maksimal 3 token verifikasi per akun per jam, dengan jeda minimal 60 detik antar permintaan. Pendaftaran ulang juga dihitung |
| BR-8 | Akun `PENDING` tidak boleh login dan tidak boleh meminjam (diterapkan di F-02 dan F-04) |
| BR-9 | Pendaftaran ulang untuk NIM yang akunnya `PENDING` memperbarui nama dan password akun itu, bukan membuat akun baru |
| BR-10 | Password: 8 sampai 64 karakter (batas atas menghindari pemotongan 72 byte pada bcrypt), minimal satu huruf dan satu angka. Disimpan hanya sebagai hash bcrypt, tidak pernah dicatat di log dan tidak pernah dikirim balik |
| BR-11 | Akun `PENDING` yang tidak pernah diverifikasi tidak dihapus otomatis pada versi ini; NIM-nya tetap bisa dipakai lagi lewat pendaftaran ulang (BR-9) |
| BR-12 | Respons kirim ulang tidak boleh membocorkan apakah sebuah email terdaftar atau sudah aktif |
| BR-13 | Verifikasi dilakukan lewat `POST` yang dipanggil halaman web, bukan lewat `GET`, agar pemindai tautan di server email yang membuka link otomatis tidak menghabiskan token |
| BR-14 | Link verifikasi disusun dari konfigurasi `APP_URL`, bukan dari header permintaan |

## 10. Alur

```mermaid
flowchart TD
  A["Calon anggota membuka /register"] --> B["Isi NIM, email kampus, nama, password"]
  B --> C{"Format, domain, dan kecocokan NIM-email valid?"}
  C -- tidak --> C1["Tampilkan galat per kolom"]
  C1 --> B
  C -- ya --> D{"NIM sudah punya akun?"}
  D -- "ya, ACTIVE atau INACTIVE" --> D1["Tolak 409 dengan arahan"]
  D -- "ya, PENDING" --> E["Perbarui nama dan password, cabut token lama"]
  D -- belum --> F["Buat akun MEMBER berstatus PENDING"]
  E --> G["Buat token baru (24 jam)"]
  F --> G
  G --> H["Kirim email berisi link verifikasi"]
  H --> I["Halaman: Cek email kampusmu"]
  I --> J["Anggota membuka email dan klik link"]
  J --> K["/verify memanggil POST verify-email"]
  K --> L{"Token valid?"}
  L -- ya --> M["Akun menjadi ACTIVE"]
  L -- kedaluwarsa --> N["Tawarkan kirim ulang"]
  N --> G
  L -- "tidak dikenal atau terpakai" --> O["Tampilkan link tidak valid"]
  M --> P["Arahkan ke /login"]
```

Proses lengkap per aktor ada di BPMN P-01.

**Contoh validasi pendaftaran**

| NIM | Email | Hasil |
|---|---|---|
| 2412005 | 2412005@students.universitasmulia.ac.id | Berhasil, akun `PENDING`, email terkirim |
| 241200 | 241200@students.universitasmulia.ac.id | Ditolak: NIM harus 7 digit angka |
| 2412005 | 2412006@students.universitasmulia.ac.id | Ditolak: email tidak sesuai NIM |
| 2412005 | 2412005@gmail.com | Ditolak: gunakan email kampus |
| 2412005 | 2412005@STUDENTS.universitasmulia.ac.id | Berhasil: email diubah menjadi huruf kecil |
| 24120AB | 24120ab@students.universitasmulia.ac.id | Ditolak: NIM harus berupa angka |

**Contoh perjalanan satu akun**

| Waktu | Kejadian | Status akun | Token aktif |
|---|---|---|---|
| 09.00 | Mendaftar dengan data valid | `PENDING` | Token A (sampai besok 09.00) |
| 09.01 | Email tidak sampai, anggota menekan Kirim ulang (jeda 60 detik terpenuhi) | `PENDING` | Token B (A dicabut) |
| 09.05 | Anggota mengklik link dari Token B | `ACTIVE` | Tidak ada (B terpakai) |
| 09.06 | Anggota mengklik link Token B lagi | `ACTIVE` | Tampil "Akun sudah aktif" |

## 11. Data dan API

### 11.1 Skema Prisma (bagian yang relevan)

```prisma
enum Role       { MEMBER STAFF ADMIN }
enum UserStatus { PENDING ACTIVE INACTIVE }
enum TokenType  { VERIFY_EMAIL RESET_PASSWORD }

model User {
  id              String     @id @default(uuid())
  nim             String?    @unique          // kosong untuk petugas dan admin
  email           String     @unique
  name            String
  password        String                      // hash bcrypt
  role            Role       @default(MEMBER)
  status          UserStatus @default(PENDING)
  emailVerifiedAt DateTime?
  createdAt       DateTime   @default(now())
  updatedAt       DateTime   @updatedAt
  tokens          VerificationToken[]
}

model VerificationToken {
  id        String    @id @default(uuid())
  userId    String
  type      TokenType
  tokenHash String    @unique                 // SHA-256 dari token mentah
  expiresAt DateTime
  usedAt    DateTime?                         // terisi saat token dipakai atau dicabut
  createdAt DateTime  @default(now())
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, type])
}
```

Perubahan dari rancangan ERD awal: kolom `token` menjadi `tokenHash` (token mentah tidak disimpan), ditambah `type` (agar F-17 Lupa password memakai tabel yang sama) dan `usedAt`. Tipe ID mengikuti keputusan ERD; jika ERD memakai angka berurutan, sesuaikan.

### 11.2 Endpoint

| Method | Path | Isi | Akses |
|---|---|---|---|
| POST | `/auth/register` | Mendaftar atau mendaftar ulang akun `PENDING` | Publik |
| POST | `/auth/verify-email` | Memverifikasi token | Publik |
| POST | `/auth/resend-verification` | Meminta link verifikasi baru | Publik |

**`POST /auth/register`**

Permintaan:
```json
{
  "nim": "2412005",
  "email": "2412005@students.universitasmulia.ac.id",
  "name": "Rina Aulia",
  "password": "buku12345"
}
```
Respons `201`:
```json
{
  "notice": "Pendaftaran berhasil. Cek email kampusmu untuk verifikasi.",
  "pendingEmail": "2412005@students.universitasmulia.ac.id",
  "emailSent": true
}
```
Dalam mode demo (`DEMO_MODE=true`) respons menambah `demoEmail` dan `demoLink` agar tautan verifikasi bisa ditampilkan di layar.

Respons galat validasi `400`:
```json
{
  "statusCode": 400,
  "code": "VALIDATION_FAILED",
  "message": "Data yang dikirim tidak valid",
  "errors": { "email": "Email harus sama dengan NIM, contoh: 2412005@students.universitasmulia.ac.id" }
}
```
`errors` berupa objek `{ kolom: pesan }`, bukan larik.

Galat lain: `409 ALREADY_EXISTS` (akun aktif atau nonaktif), `429 RATE_LIMITED`.

**`POST /auth/verify-email`**

Permintaan: `{ "token": "<token dari link>" }`
Respons `200`: `{ "status": "ACTIVE" }`.
Galat `400` dengan `code`: `TOKEN_INVALID` (tidak dikenal), `TOKEN_EXPIRED` (lewat 24 jam), `TOKEN_USED` (sudah dipakai atau dicabut dan akun belum aktif).

**`POST /auth/resend-verification`**

Permintaan: `{ "identifier": "2412005" }` (NIM atau email).
Respons `200`: `{ "notice": "Jika email terdaftar dan belum diverifikasi, link baru telah dikirim." }`
Galat `429 RATE_LIMITED` bila melewati BR-7 (jeda 60 detik).

### 11.3 Konfigurasi

| Variabel | Fungsi | Contoh |
|---|---|---|
| `ALLOWED_EMAIL_DOMAIN` | Domain email kampus | `students.universitasmulia.ac.id` |
| `APP_URL` | Alamat dasar aplikasi web untuk menyusun link | `https://perpustakaan.example.ac.id` |
| `VERIFICATION_TOKEN_TTL_HOURS` | Masa berlaku token | `24` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Server email | dari penyedia SMTP |
| `MAIL_FROM` | Alamat pengirim | `Perpustakaan <no-reply@...>` |

### 11.4 Isi Email

- **Subjek:** Verifikasi akun Perpustakaan
- **Isi:** salam dengan nama anggota, satu kalimat penjelasan, tombol dan teks link "Verifikasi akun", masa berlaku ("berlaku 24 jam"), serta kalimat "Jika bukan kamu yang mendaftar, abaikan email ini."
- Nama anggota tidak dimasukkan ke header email, dan teks nama di badan email di-escape.

## 12. Tampilan

**Halaman `/register`**
- Kolom: NIM (bantuan: "7 digit, contoh 2412005"), email kampus (bantuan: "Harus sama dengan NIM"), nama lengkap, password (tombol tampilkan dan sembunyikan), konfirmasi password.
- Galat muncul di bawah kolom terkait; kolom pertama yang salah mendapat fokus.
- Tombol Daftar tidak aktif selama permintaan berjalan (mencegah klik ganda) dan menampilkan indikator memuat.
- Tautan "Sudah punya akun? Masuk" ke `/login`.

**Keadaan "Cek email kampusmu"** (setelah pendaftaran berhasil)
- Menampilkan alamat email tujuan, petunjuk membuka email, dan catatan "Cek folder spam jika tidak ada".
- Tombol Kirim ulang email dengan hitung mundur 60 detik; menampilkan pesan khusus jika `emailSent` bernilai false.

**Halaman `/verify`**

| Keadaan | Tampilan |
|---|---|
| Memproses | Indikator memuat dan teks "Memverifikasi akunmu..." |
| Berhasil | Pesan sukses dan tombol Masuk |
| Sudah aktif | "Akunmu sudah aktif" dan tombol Masuk |
| Kedaluwarsa | Pesan "Link sudah kedaluwarsa" dan formulir singkat kirim ulang (isi email) |
| Tidak valid atau terpakai | Pesan "Link tidak valid" dan tautan ke halaman daftar |
| Token tidak ada di URL | Pesan "Link tidak lengkap" |
| Gagal jaringan | Pesan gagal dan tombol Coba lagi |

**Umum:** tampilan nyaman mulai lebar 360 px, setiap kolom punya label yang terhubung ke input, galat dibacakan pembaca layar, dan seluruh form bisa dipakai hanya dengan keyboard.

## 13. Kasus Tidak Normal

| Kasus | Perilaku |
|---|---|
| NIM bukan 7 digit angka | 400, galat di kolom NIM |
| Email bukan domain kampus | 400, galat di kolom email |
| Email tidak sama dengan NIM | 400, galat di kolom email |
| Email memakai huruf besar atau spasi di tepi | Dirapikan dulu, lalu divalidasi seperti biasa |
| Password terlalu pendek, tanpa angka, atau lebih dari 64 karakter | 400, galat di kolom password |
| Konfirmasi password berbeda | Ditolak di browser sebelum permintaan dikirim |
| Permintaan membawa `role`, `status`, atau kolom lain | 400; tidak ada akun yang dibuat |
| NIM milik akun `ACTIVE` | 409, pesan "NIM sudah terdaftar, silakan masuk" |
| NIM milik akun `INACTIVE` | 409, pesan "Akun dinonaktifkan, hubungi petugas perpustakaan" |
| NIM milik akun `PENDING` | 201; data diperbarui dan link baru dikirim (FR-13) |
| Dua pendaftaran dengan NIM sama pada saat bersamaan | Satu membuat akun; yang lain diperlakukan sebagai pendaftaran ulang akun `PENDING`; tidak ada galat 500 |
| Pengiriman email gagal atau melewati batas waktu 10 detik | Akun tetap dibuat; `emailSent: false`; halaman menawarkan kirim ulang |
| Link dibuka tanpa token | Pesan "Link tidak lengkap" |
| Token dikenal tetapi kedaluwarsa | 400 `TOKEN_EXPIRED` dan tawaran kirim ulang |
| Token sudah dipakai dan akun `ACTIVE` | 400 `TOKEN_USED` |
| Token sudah dipakai atau dicabut dan akun masih `PENDING` | 400 `TOKEN_USED`; anggota diminta memakai link terbaru atau kirim ulang |
| Dua klik link yang sama bersamaan | Satu berhasil `ACTIVE`; yang lain `TOKEN_USED` |
| Admin menonaktifkan akun lalu link lama diklik | Ditolak, status tetap `INACTIVE` |
| Kirim ulang untuk email yang tidak terdaftar atau sudah aktif | 202 dengan pesan yang sama, tanpa mengirim email |
| Kirim ulang lebih dari batas atau sebelum jeda 60 detik | 429 dengan pesan "Coba lagi beberapa saat" |
| Mendaftar lagi setelah akun sudah aktif dari perangkat lain | 409 seperti NIM milik akun `ACTIVE` |

## 14. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan | Target |
|---|---|---|---|
| NFR-1 | Performa | Waktu respons `POST /auth/register` di luar waktu pengiriman email | ≤ 500 ms p95 |
| NFR-2 | Performa | Waktu email terkirim setelah pendaftaran pada SMTP normal | ≤ 30 detik |
| NFR-3 | Keamanan | Password di-hash bcrypt, token disimpan sebagai hash, token dan password tidak masuk log, semua lalu lintas lewat HTTPS | Tidak ada password atau token mentah di database maupun log |
| NFR-4 | Keamanan | Pembatasan laju: pendaftaran 10 permintaan per menit per IP, verifikasi 20 per menit per IP, kirim ulang sesuai BR-7 | Selebihnya ditolak 429 |
| NFR-5 | Konkurensi | Pendaftaran dan verifikasi bersamaan tidak merusak data | Tidak ada akun ganda; satu token hanya berhasil sekali |
| NFR-6 | Aksesibilitas dan responsif | Halaman dapat dipakai di layar 360 px ke atas, dengan label, fokus, dan navigasi keyboard | Lolos pemeriksaan manual |
| NFR-7 | Keandalan | Kegagalan server email tidak menggagalkan pendaftaran | Akun tetap dibuat, ada jalur kirim ulang |
| NFR-8 | Infrastruktur | Tidak menambah layanan selain SMTP | 0 layanan baru |
| NFR-9 | Bahasa | Seluruh teks antarmuka dan email berbahasa Indonesia | 100% |

**Aturan konkurensi dan transaksi**
- Pembuatan akun dan token berjalan dalam satu transaksi; pengiriman email dilakukan **setelah** transaksi selesai dan tidak pernah di dalam transaksi.
- Benturan indeks unik NIM atau email (kode Prisma `P2002`) ditangani sebagai pendaftaran ulang atau 409, bukan galat server.
- Verifikasi memakai pembaruan bersyarat: token hanya ditandai terpakai jika `usedAt` masih kosong dan belum kedaluwarsa; akun hanya diaktifkan jika statusnya masih `PENDING`. Jika jumlah baris yang berubah nol, permintaan ditolak.
- Menghitung batas kirim ulang cukup dengan menghitung token `VERIFY_EMAIL` milik akun yang dibuat dalam 1 jam terakhir, tanpa tabel tambahan.

## 15. Keamanan dan Privasi

**Data yang diproses:** NIM, nama, email kampus, dan password (hash). NIM dan nama adalah data pribadi mahasiswa.

| Ancaman | Penanganan |
|---|---|
| Mendaftar dengan NIM orang lain | Email wajib sama dengan NIM dan wajib diverifikasi lewat kotak masuknya (BR-2, G-4) |
| Menaikkan peran lewat permintaan (mass assignment) | DTO hanya menerima kolom yang diizinkan; kolom lain ditolak (FR-8) |
| Menebak atau mencuri token | Token 32 byte acak, disimpan sebagai hash, berlaku 24 jam, sekali pakai, hanya lewat HTTPS |
| Pemindai tautan email menghabiskan token | Verifikasi lewat `POST` dari halaman web (BR-13) |
| Spam email ke alamat orang lain | Pembatasan laju per IP dan batas per akun (NFR-4, BR-7); alamat tujuan hanya domain kampus |
| Membongkar email yang terdaftar | Respons kirim ulang selalu sama (BR-12). Pendaftaran memang memberi tahu bahwa NIM sudah terdaftar, risiko ini diterima demi kemudahan pengguna dan ditahan oleh pembatasan laju |
| Tautan palsu karena header `Host` dimanipulasi | Link disusun dari `APP_URL` (BR-14) |
| Kebocoran lewat log | Password, token, dan isi email tidak ditulis ke log |
| XSS lewat kolom nama | Nama di-escape saat ditampilkan dan saat disisipkan ke email |
| Penyisipan header email | Nama tidak dimasukkan ke header email |

**Privasi:** data yang dikumpulkan hanya yang dibutuhkan untuk layanan peminjaman. Email dipakai untuk verifikasi (dan nanti untuk lupa password), tidak untuk promosi.

## 16. Pemantauan dan Logging

Kejadian yang dicatat di log aplikasi, tanpa password, token, atau alamat email lengkap:

| Kejadian | Isi yang dicatat |
|---|---|
| Akun dibuat | ID akun, waktu |
| Email verifikasi dikirim | ID akun, berhasil atau gagal, penyebab singkat bila gagal |
| Verifikasi berhasil atau ditolak | ID akun bila ada, kode galat |
| Batas laju terlampaui | Endpoint, IP |

Yang diperhatikan setelah rilis: lonjakan galat pengiriman email, banyaknya `TOKEN_EXPIRED` (tanda email lambat atau masuk spam), dan lonjakan `429` pada pendaftaran. Tidak ada alert atau dashboard baru pada rilis ini.

## 17. Strategi Pengujian dan Test Case

| Tingkat | Cakupan |
|---|---|
| Unit backend | Validator NIM, email, nama, password; `AuthService.register`, `verifyEmail`, `resendVerification`; pembuatan dan hash token |
| Integrasi API | Ketiga endpoint terhadap database uji, termasuk benturan indeks unik dan pembatasan laju |
| Unit frontend | Validasi form, pesan galat per kolom, keadaan halaman `/verify` |
| Manual | Alur lengkap dengan email sungguhan atau layanan email uji (misalnya Mailtrap), tampilan 360 px dan navigasi keyboard |

| ID | Skenario | Hasil yang diharapkan | AC |
|---|---|---|---|
| TC-1 | Daftar dengan data valid | 201; akun `MEMBER` `PENDING`; satu token; email terkirim | AC-1, AC-32 |
| TC-2 | NIM 6 digit, 8 digit, dan berisi huruf | 400 pada kolom NIM | AC-2 |
| TC-3 | Email `@gmail.com` | 400 pada kolom email | AC-3 |
| TC-4 | NIM 2412005 dengan email 2412006@... | 400 pada kolom email | AC-4 |
| TC-5 | Email huruf besar dengan spasi di tepi | Berhasil; email tersimpan huruf kecil dan tanpa spasi | AC-5 |
| TC-6 | Password 7 karakter, tanpa angka, tanpa huruf, 65 karakter | 400 pada kolom password | AC-6 |
| TC-7 | Nama kosong, 2 karakter, dan berisi simbol terlarang | 400 pada kolom nama | AC-7 |
| TC-8 | Kirim tambahan `"role": "ADMIN"` | 400; tidak ada akun baru | AC-8 |
| TC-9 | Daftar dengan NIM milik akun `ACTIVE` | 409 | AC-9 |
| TC-10 | Daftar ulang dengan NIM milik akun `PENDING` dan password baru | 201; tetap satu akun; password baru berlaku; token lama dicabut | AC-10 |
| TC-11 | Daftar dengan NIM milik akun `INACTIVE` | 409 dengan pesan hubungi petugas | AC-11 |
| TC-12 | Dua pendaftaran NIM sama pada saat bersamaan | Satu akun; tidak ada 500 | AC-12 |
| TC-13 | Periksa database setelah pendaftaran | Password berupa hash bcrypt; token berupa hash, bukan token mentah | AC-13 |
| TC-14 | Klik link valid | Status `ACTIVE`, `emailVerifiedAt` terisi, token terpakai | AC-14 |
| TC-15 | Klik link yang sama sesudah akun aktif | Tampil "Akun sudah aktif" | AC-15 |
| TC-16 | Ubah `expiresAt` ke masa lalu, lalu klik link | `TOKEN_EXPIRED` dan tawaran kirim ulang | AC-16 |
| TC-17 | Kirim token acak yang tidak dikenal | `TOKEN_INVALID` | AC-17 |
| TC-18 | Dua klik link yang sama bersamaan | Satu `ACTIVE`; yang lain tidak mengaktifkan dua kali | AC-18 |
| TC-19 | Kirim ulang untuk akun `PENDING` | Token lama dicabut; token baru dibuat; email terkirim | AC-19 |
| TC-20 | Kirim ulang untuk email tak terdaftar dan untuk akun aktif | Respons 202 identik; tidak ada email | AC-20 |
| TC-21 | Kirim ulang 4 kali dalam 1 jam, dan 2 kali dalam 60 detik | Permintaan ke-4 dan permintaan yang terlalu cepat ditolak 429 | AC-21 |
| TC-22 | Matikan SMTP lalu daftar | Akun dibuat; `emailSent: false`; halaman menawarkan kirim ulang | AC-22 |
| TC-23 | Login dengan akun `PENDING` | Ditolak (diuji bersama F-02) | AC-23 |
| TC-24 | Kirim pendaftaran melebihi 10 kali per menit dari satu IP | Kelebihannya ditolak 429 | AC-24 |
| TC-25 | Periksa respons dan log setelah pendaftaran dan verifikasi | Tidak memuat password atau token | AC-25 |
| TC-26 | Ubah header `Host` lalu daftar | Link di email tetap memakai `APP_URL` | AC-26 |
| TC-27 | Buka halaman di lebar 360 px dan pakai hanya keyboard | Semua kolom dan tombol terjangkau dan terbaca | AC-27 |
| TC-28 | Buka link verifikasi tanpa menjalankan skrip halaman (simulasi pemindai) | Status akun tidak berubah | AC-28 |
| TC-29 | Admin menonaktifkan akun `PENDING`, lalu link diklik | Ditolak; tetap `INACTIVE` | AC-29 |
| TC-30 | Ukur waktu respons pendaftaran dengan SMTP dinonaktifkan | ≤ 500 ms p95 | AC-30 |
| TC-31 | Verifikasi berhasil | Diarahkan ke `/login`; belum ada sesi login | AC-31 |
| TC-32 | Pendaftaran berhasil | Halaman "Cek email kampusmu" tampil dengan alamat tujuan dan tombol kirim ulang | AC-32 |

## 18. Acceptance Criteria

| ID | Kriteria | Kebutuhan |
|---|---|---|
| AC-1 | Pendaftaran valid membuat satu akun `MEMBER` `PENDING` dan satu token `VERIFY_EMAIL`, lalu email dikirim | FR-1, FR-7, FR-9, FR-10, G-1 |
| AC-2 | NIM yang bukan 7 digit angka ditolak dengan galat pada kolom NIM | FR-2, BR-1 |
| AC-3 | Email di luar domain kampus ditolak | FR-3, BR-2 |
| AC-4 | Email yang bagian depannya berbeda dari NIM ditolak | FR-3, BR-2, G-4 |
| AC-5 | Spasi di tepi dibuang dan email disimpan dalam huruf kecil | FR-4 |
| AC-6 | Password yang tidak memenuhi aturan ditolak | FR-6, BR-10 |
| AC-7 | Nama yang tidak memenuhi aturan ditolak | FR-5 |
| AC-8 | Permintaan dengan kolom `role` atau `status` ditolak dan tidak membuat akun | FR-8, BR-4, G-5 |
| AC-9 | NIM milik akun `ACTIVE` ditolak dengan 409 | FR-12, BR-3, G-3 |
| AC-10 | Pendaftaran ulang akun `PENDING` memperbarui akun yang sama dan mencabut token lama | FR-13, BR-9 |
| AC-11 | NIM milik akun `INACTIVE` ditolak dengan pesan khusus | FR-12 |
| AC-12 | Pendaftaran bersamaan dengan NIM sama menghasilkan satu akun tanpa galat 500 | NFR-5, BR-3 |
| AC-13 | Database tidak berisi password atau token mentah | NFR-3, BR-5, BR-10 |
| AC-14 | Token valid mengubah akun menjadi `ACTIVE` dan mengisi `emailVerifiedAt` | FR-15, G-2 |
| AC-15 | Link yang diklik pada akun aktif menampilkan "Akun sudah aktif" | FR-17 |
| AC-16 | Token kedaluwarsa memberi `TOKEN_EXPIRED` dan tawaran kirim ulang | FR-16 |
| AC-17 | Token tidak dikenal memberi `TOKEN_INVALID` | FR-16 |
| AC-18 | Dua verifikasi bersamaan atas token yang sama hanya mengaktifkan sekali | NFR-5, BR-5 |
| AC-19 | Kirim ulang mencabut token lama dan membuat token baru | FR-18, BR-6 |
| AC-20 | Respons kirim ulang identik untuk email terdaftar, tak terdaftar, dan sudah aktif | FR-18, BR-12 |
| AC-21 | Permintaan kirim ulang melebihi batas ditolak 429 | FR-19, BR-7 |
| AC-22 | Kegagalan email tidak menggagalkan pendaftaran dan menyediakan kirim ulang | FR-20, NFR-7 |
| AC-23 | Akun `PENDING` tidak bisa login atau meminjam | BR-8 |
| AC-24 | Pendaftaran melebihi batas per IP ditolak 429 | NFR-4 |
| AC-25 | Log dan respons tidak memuat password atau token | NFR-3 |
| AC-26 | Link verifikasi selalu disusun dari `APP_URL` | BR-14 |
| AC-27 | Halaman memenuhi pemeriksaan 360 px, label, dan navigasi keyboard, dengan pesan galat berbahasa Indonesia | NFR-6, NFR-9, FR-22 |
| AC-28 | Membuka link tanpa menjalankan halaman tidak mengubah data | BR-13 |
| AC-29 | Akun `INACTIVE` tidak bisa diaktifkan lewat token | BR-4 |
| AC-30 | Waktu respons pendaftaran di luar pengiriman email ≤ 500 ms p95 | NFR-1 |
| AC-31 | Setelah verifikasi pengguna diarahkan ke login dan tidak otomatis masuk | FR-21 |
| AC-32 | Setelah pendaftaran muncul keadaan "Cek email kampusmu" lengkap dengan alamat tujuan dan tombol kirim ulang | FR-11 |

## 19. Definition of Done

- [ ] Semua FR dan NFR terpenuhi, dan semua AC lolos.
- [ ] Test unit dan integrasi backend serta test frontend lolos.
- [ ] Uji manual TC-1 sampai TC-32 dicatat hasilnya.
- [ ] Endpoint terdokumentasi di Swagger.
- [ ] Migrasi Prisma untuk `User` dan `VerificationToken` berhasil dijalankan.
- [ ] Email verifikasi diuji sampai ke kotak masuk sungguhan (bukan hanya layanan uji).
- [ ] PRD diperbarui bila perilaku akhir berbeda.

## 20. Dependensi dan Asumsi

**Dependensi**
- Layanan SMTP yang dapat dipakai untuk mengirim email.
- Domain `APP_URL` dengan HTTPS agar link di email aman dibuka.
- F-02 Login menolak akun `PENDING` (BR-8).
- F-16 Kelola akun dan peran dapat menonaktifkan akun dan membuat akun petugas.
- F-17 Lupa password memakai tabel `VerificationToken` dengan tipe `RESET_PASSWORD`.

**Asumsi**
- Semua mahasiswa memiliki email kampus yang aktif dan berbentuk `NIM@students.universitasmulia.ac.id`. Bentuk ini diambil dari satu contoh dan perlu dikonfirmasi ke pihak kampus.
- Email kampus diterima tanpa penundaan yang lama.
- Layanan SMTP gratis atau uji cukup untuk beban tugas ini.
- Waktu pada server dan basis data disimpan dalam UTC.

## 21. Risiko dan Rilis

| Risiko | Penanganan |
|---|---|
| Email verifikasi masuk folder spam atau tertunda | Teks email sederhana, alamat pengirim konsisten, tombol kirim ulang, dan petunjuk memeriksa spam |
| Ada mahasiswa yang emailnya tidak mengikuti pola `NIM@...` | Dicatat sebagai asumsi; bila terjadi, aturan BR-2 diubah menjadi hanya memeriksa domain, dengan verifikasi petugas sebagai cadangan |
| Layanan SMTP gratis punya batas harian | Pembatasan laju dan batas kirim ulang menekan jumlah email; pantau galat pengiriman |
| Pendaftaran massal untuk membebani SMTP atau database | Pembatasan laju per IP (NFR-4) |
| NIM "terkunci" oleh pendaftaran yang tidak selesai | Pendaftaran ulang akun `PENDING` diizinkan (BR-9) |

**Rilis:** satu tahap. Rollback cukup mengembalikan versi aplikasi sebelumnya. Data akun yang sudah dibuat tidak dihapus oleh rollback, sehingga migrasi `VerificationToken` sebaiknya tidak dibalik setelah ada pengguna.

## 22. Keputusan dan Pertanyaan Terbuka

**Keputusan**

| ID | Soal | Keputusan |
|---|---|---|
| K-1 | Cara verifikasi anggota | Link ke email kampus (tidak lewat petugas) |
| K-2 | Hubungan NIM dan email | Email wajib `NIM@students.universitasmulia.ac.id`, sehingga NIM ikut terbukti lewat verifikasi email |
| K-3 | Verifikasi lewat `GET` atau `POST` | `POST` dari halaman web, agar tidak termakan pemindai tautan (BR-13) |
| K-4 | Isi token di database | Hanya hash, bukan token mentah (BR-5) |
| K-5 | Akun `PENDING` yang mendaftar ulang | Memperbarui akun yang sama (BR-9) |
| K-6 | Setelah verifikasi | Diarahkan ke login, tanpa login otomatis (FR-21) |
| K-7 | Pesan "NIM sudah terdaftar" | Dibuka apa adanya demi kemudahan pengguna, ditahan dengan pembatasan laju |
| K-8 | Pembersihan akun `PENDING` lama | Ditunda (BR-11) |
| K-9 | Tabel token | Dipakai bersama F-17 lewat kolom `type` |

**Pertanyaan terbuka**
- Apakah seluruh email mahasiswa benar-benar mengikuti pola `NIM@students.universitasmulia.ac.id` (asumsi K-2)?
- Apakah pihak kampus membatasi pengiriman email ke domain mereka dari layanan SMTP luar? Perlu diuji sebelum rilis.