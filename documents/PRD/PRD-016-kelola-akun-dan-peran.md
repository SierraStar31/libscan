# PRD-016 — Kelola Akun dan Peran

## 1. Informasi Dokumen

| Item | Isi |
|---|---|
| ID | PRD-016 |
| Versi | 0.1 |
| Status | Draf, menunggu pemeriksaan |
| Tanggal | 2026-12-14 |
| Penanggung jawab | [isi nama penanggung jawab] |
| Fitur | F-16 Kelola akun dan peran |
| Proses terkait | P-11 Pengelolaan Akun dan Peran (BPMN P-11) |
| Modul | Pengguna (`admin/users`) |
| Aplikasi | `perpustakaan-api`, `perpustakaan-web` |
| Fitur terkait | F-01 Registrasi, F-02 Login dan kontrol akses, F-17 Lupa password, F-15 Dashboard |

## 2. Ringkasan

Admin mengelola siapa yang boleh melakukan apa di sistem: membuat **akun petugas dan admin** (yang tidak bisa dibuat lewat pendaftaran umum), mengubah **peran** akun, dan **menonaktifkan** atau mengaktifkan kembali akun. Perubahan peran dan status berlaku **langsung** pada permintaan berikutnya karena sistem memeriksa database pada setiap permintaan (PRD-002). Sistem menjaga agar admin tidak mengunci dirinya sendiri atau menghilangkan admin terakhir.

## 3. Latar Belakang dan Masalah

- Pendaftaran umum hanya menghasilkan anggota; akun petugas dan admin butuh jalur terkontrol.
- Petugas bisa berganti: akun mereka harus dapat dinonaktifkan tanpa menghapus jejak tindakan mereka.
- Anggota yang menyalahgunakan layanan perlu dapat dinonaktifkan.
- Kesalahan seperti menonaktifkan diri sendiri atau menurunkan admin terakhir membuat sistem tidak dapat dikelola.
- Akun yang belum diverifikasi emailnya tidak boleh dapat dilewati verifikasinya lewat jalur admin (menjaga jaminan bahwa semua anggota aktif terbukti memiliki email kampus).

## 4. Tujuan

| ID | Tujuan | Ukuran berhasil |
|---|---|---|
| G-1 | Petugas dan admin hanya lahir dari jalur admin | 100% akun `STAFF` dan `ADMIN` dibuat lewat fitur ini atau data awal (seed) |
| G-2 | Perubahan langsung berlaku | Akun yang dinonaktifkan atau diubah perannya ditolak pada permintaan berikutnya |
| G-3 | Tidak ada pengunci diri | 0 kejadian tanpa admin aktif; 0 admin menonaktifkan atau menurunkan dirinya sendiri |
| G-4 | Jejak tidak hilang | 0 akun dihapus permanen; tindakan petugas lama tetap tercatat |
| G-5 | Jaminan verifikasi terjaga | 0 anggota `ACTIVE` tanpa `emailVerifiedAt` akibat tindakan admin |
| G-6 | Hanya admin | 0 akses petugas dan anggota ke fitur ini |

## 5. Scope

**Dikerjakan**
- Daftar akun dengan pencarian dan filter peran dan status.
- Membuat akun petugas atau admin (email dan password awal).
- Mengubah peran dan status akun, dengan aturan pengaman.
- Data awal (seed) untuk admin pertama.

**Ditunda**
- Menghapus akun secara permanen.
- Reset password oleh admin (pengguna memakai Lupa password, F-17).
- Riwayat perubahan (audit log) yang dapat dilihat di antarmuka.
- Undangan lewat email dengan tautan atur password.

**Tidak dikerjakan**
- Mengubah NIM, email, atau nama akun.
- Aktivasi manual akun `PENDING` tanpa verifikasi email.
- Peran dan izin yang dapat disesuaikan (hanya tiga peran tetap).

## 6. Pengguna dan Hak Akses

Pengguna: admin (`ADMIN`) saja. Petugas dan anggota mendapat 403 pada seluruh endpoint `/admin/users*` (matriks di PRD-002).

## 7. User Story

- **US-1** Sebagai admin, saya ingin membuat akun petugas baru, supaya petugas dapat bekerja di sistem.
- **US-2** Sebagai admin, saya ingin mengubah peran akun, supaya tugas dapat dialihkan.
- **US-3** Sebagai admin, saya ingin menonaktifkan akun petugas yang berhenti atau anggota yang menyalahgunakan, tanpa menghapus datanya.
- **US-4** Sebagai admin, saya ingin mengaktifkan kembali akun yang dinonaktifkan karena salah, supaya pemiliknya dapat memakainya lagi.
- **US-5** Sebagai admin, saya ingin sistem mencegah saya menonaktifkan diri sendiri atau menghapus admin terakhir, supaya sistem tetap dapat dikelola.
- **US-6** Sebagai admin, saya ingin mencari dan menyaring akun, supaya cepat menemukan yang saya cari.
- **US-7** Sebagai pengelola, saya ingin akun yang dinonaktifkan langsung tidak bisa dipakai, supaya penyalahgunaan segera berhenti.
- **US-8** Sebagai pengelola, saya ingin tindakan lama petugas tetap tercatat setelah akunnya dinonaktifkan, supaya jejak tetap ada.

## 8. Kebutuhan Fungsional

| ID | Kebutuhan | Story |
|---|---|---|
| FR-1 | `GET /admin/users` mengembalikan daftar akun berpaginasi (awal 20, maksimal 100): nama, NIM, email, peran, status, tanggal dibuat | US-6 |
| FR-2 | Filter `role`, `status`, dan pencarian `q` (NIM awalan, nama, email) | US-6 |
| FR-3 | `POST /admin/users` membuat akun `STAFF` atau `ADMIN` dengan `name`, `email`, `password`, dan `role`; akun langsung `ACTIVE`; `nim` kosong | US-1 |
| FR-4 | Email akun petugas atau admin harus unik di seluruh pengguna dan tidak dibatasi pada domain kampus | US-1 |
| FR-5 | `PATCH /admin/users/:id/role` mengubah peran antara `MEMBER`, `STAFF`, dan `ADMIN` | US-2 |
| FR-6 | `PATCH /admin/users/:id/status` mengubah status antara `ACTIVE` dan `INACTIVE` | US-3, US-4 |
| FR-7 | Admin tidak dapat mengubah peran atau status akunnya sendiri | US-5 |
| FR-8 | Peran admin terakhir yang `ACTIVE` tidak dapat diturunkan dan tidak dapat dinonaktifkan; harus tersisa minimal satu admin aktif | US-5 |
| FR-9 | Mengaktifkan kembali akun (`INACTIVE` ke `ACTIVE`) hanya diizinkan bila `emailVerifiedAt` terisi (untuk `MEMBER`) atau akun adalah `STAFF` atau `ADMIN`; akun anggota `INACTIVE` yang belum pernah terverifikasi ditolak 400 `VALIDATION_FAILED` | US-4 |
| FR-10 | Akun `PENDING` dapat dinonaktifkan tetapi tidak dapat diubah menjadi `ACTIVE` oleh admin; aktivasinya hanya lewat link verifikasi email (F-01) | US-3 |
| FR-11 | Perubahan peran atau status berlaku pada permintaan berikutnya karena guard memuat akun dari database pada setiap permintaan (FR-8 PRD-002) | US-7 |
| FR-12 | Tidak ada endpoint penghapusan akun; riwayat pinjaman, denda, dan jejak tindakan tetap terhubung ke akun yang dinonaktifkan | US-8 |
| FR-13 | Akun yang dinonaktifkan tetap muncul pada riwayat dan daftar pinjaman, sebagai pengguna dengan status Nonaktif | US-8 |
| FR-14 | Password akun baru memenuhi aturan password (8 sampai 64 karakter, minimal satu huruf dan satu angka) | US-1 |
| FR-15 | Halaman `/admin/users` berisi tabel, filter, pencarian, tombol Tambah Petugas, dan tombol Ubah Peran serta Nonaktifkan atau Aktifkan per baris, masing-masing dengan dialog konfirmasi | US-1, US-2, US-3 |
| FR-16 | Setelah membuat akun, halaman menampilkan pesan "Berikan email dan password awal kepada yang bersangkutan; minta ia memakai Lupa password untuk menetapkan password sendiri" | US-1 |
| FR-17 | Data awal (`prisma db seed`) membuat satu akun admin dari variabel lingkungan `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, dan `SEED_ADMIN_NAME` bila belum ada admin | US-1 |
| FR-18 | Hanya `ADMIN` yang dapat memanggil semua endpoint ini | US-6 |

## 9. Aturan Bisnis

| ID | Aturan |
|---|---|
| BR-1 | Akun `STAFF` dan `ADMIN` hanya dibuat oleh admin atau seed; pendaftaran umum selalu `MEMBER` (BR-4 PRD-001) |
| BR-2 | Akun petugas dan admin yang dibuat admin berstatus `ACTIVE`, tanpa NIM, dan tanpa verifikasi email |
| BR-3 | Tiga peran tetap: `MEMBER`, `STAFF`, `ADMIN`; tidak ada peran khusus lain |
| BR-4 | Admin tidak boleh mengubah peran atau status dirinya sendiri |
| BR-5 | Selalu ada minimal satu `ADMIN` dengan status `ACTIVE` |
| BR-6 | Aktivasi akun anggota hanya lewat verifikasi email; admin tidak dapat mengaktifkan akun `PENDING` atau anggota yang belum pernah terverifikasi (BR-4 PRD-001, G-2 PRD-001) |
| BR-7 | Tidak ada penghapusan akun; akun hanya dinonaktifkan |
| BR-8 | Menonaktifkan anggota tidak menghapus pinjaman, denda, atau reservasinya; pinjamannya tetap dapat dikembalikan oleh petugas dan dendanya tetap dapat dilunasi |
| BR-9 | Menurunkan petugas menjadi `MEMBER` tidak mengubah data tindakan lamanya (`returnedById`, `paidById`, `lostById`) |
| BR-10 | Email, NIM, dan nama tidak dapat diubah lewat fitur ini |
| BR-11 | Password awal dibuat admin dan tidak disimpan dalam bentuk yang dapat dibaca; hanya hash bcrypt yang tersimpan |

**Matriks perubahan yang diizinkan**

| Dari | Ke | Syarat |
|---|---|---|
| `ACTIVE` | `INACTIVE` | Bukan diri sendiri; bukan admin aktif terakhir |
| `INACTIVE` | `ACTIVE` | Bukan diri sendiri; untuk anggota harus pernah terverifikasi |
| `PENDING` | `INACTIVE` | Bukan diri sendiri |
| `PENDING` | `ACTIVE` | **Tidak diizinkan** |
| peran apa pun | peran lain | Bukan diri sendiri; bukan admin aktif terakhir bila diturunkan |

## 10. Alur

```mermaid
flowchart TD
  A["Admin membuka /admin/users"] --> B{"Aksi"}
  B -- "Tambah Petugas" --> C["Isi nama, email, password, peran"]
  C --> D{"Valid dan email belum dipakai?"}
  D -- tidak --> D1["Galat per kolom atau 409"]
  D -- ya --> E["Akun STAFF atau ADMIN dibuat, langsung ACTIVE"]
  B -- "Ubah peran" --> F{"Diri sendiri atau admin aktif terakhir?"}
  F -- ya --> F1["Ditolak"]
  F -- tidak --> G["Peran berubah, berlaku pada permintaan berikutnya"]
  B -- "Nonaktifkan atau Aktifkan" --> H{"Diizinkan menurut matriks?"}
  H -- tidak --> H1["Ditolak dengan alasan"]
  H -- ya --> I["Status berubah, berlaku pada permintaan berikutnya"]
```

Proses lengkap per aktor ada di BPMN P-11.

## 11. Data dan API

Tabel: `User` (lihat PRD-001 dan PRD-002). Tidak ada kolom baru.

| Method | Path | Isi | Akses |
|---|---|---|---|
| GET | `/admin/users` | Daftar akun | `ADMIN` |
| POST | `/admin/users` | Membuat akun petugas atau admin | `ADMIN` |
| PATCH | `/admin/users/:id/role` | Mengubah peran | `ADMIN` |
| PATCH | `/admin/users/:id/status` | Mengubah status | `ADMIN` |

**`GET /admin/users`** — parameter: `role`, `status`, `q`, `page`, `limit`. Item: `{ "id", "name", "nim", "email", "role", "status", "createdAt" }`.

**`POST /admin/users`**
```json
{ "name": "Budi Santoso", "email": "budi@perpustakaan.example.ac.id",
  "password": "buku12345", "role": "STAFF" }
```
Respons `201`: `{ "success": "Akun dibuat. Berikan email dan password awal kepada yang bersangkutan; ..." }` (password tidak pernah dikembalikan). Galat: `400 VALIDATION_FAILED` (termasuk email yang sudah dipakai, dengan `errors.email`), `403`.

**`PATCH /admin/users/:id/role`** — permintaan `{ "role": "ADMIN" }`, respons `200` `{ "success": "Peran diperbarui" }`. Galat: `409 CANNOT_CHANGE_SELF`, `409 LAST_ADMIN`, `404 NOT_FOUND`, `400`.

**`PATCH /admin/users/:id/status`** — permintaan `{ "status": "INACTIVE" }`, respons `200` `{ "success": "Status diperbarui" }`. Galat: `409 CANNOT_CHANGE_SELF`, `409 LAST_ADMIN`, `400 VALIDATION_FAILED` (misalnya `PENDING` ke `ACTIVE`, atau anggota yang belum memverifikasi email), `404 NOT_FOUND`.

**Pengamanan admin terakhir:** sebelum mengubah peran atau status admin, server menghitung jumlah admin aktif lain (`otherActiveAdmins`); bila nol, permintaan ditolak `LAST_ADMIN`. (SQLite tidak punya `SELECT ... FOR UPDATE`; pemeriksaan dan penulisan berjalan berurutan di satu proses.)

**Data awal:** skrip `prisma/seed.ts` membuat admin bila belum ada admin, dari `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, dan `SEED_ADMIN_NAME`; password di-hash bcrypt.

## 12. Tampilan

**`/admin/users`** (hanya admin; menu "Kelola Akun" tidak tampil untuk peran lain)
- Pencarian ("Cari NIM, nama, atau email"), filter peran dan status, tombol **Tambah Petugas**.
- Tabel: nama, NIM, email, peran (lencana), status (lencana: Aktif, Menunggu verifikasi, Nonaktif), tanggal dibuat, tindakan.
- Tindakan per baris: **Ubah Peran** (pilihan peran dengan dialog konfirmasi), **Nonaktifkan** atau **Aktifkan**. Untuk baris diri sendiri dan admin aktif terakhir, tombol nonaktif disertai alasan. Untuk akun `PENDING`, tombol Aktifkan tidak ada dengan keterangan "Diaktifkan lewat link verifikasi email".
- Dialog **Tambah Petugas**: nama, email, password awal, peran (Petugas atau Admin); setelah sukses menampilkan petunjuk menyerahkan kredensial dan menyarankan memakai Lupa password.
- Keadaan memuat, kosong, dan gagal; paginasi.

Dapat dipakai di laptop dan HP; tabel menjadi kartu di layar sempit.

## 13. Kasus Tidak Normal

| Kasus | Perilaku |
|---|---|
| Email sudah dipakai akun lain | 400 `VALIDATION_FAILED` dengan `errors.email` |
| Peran yang dikirim `MEMBER` pada pembuatan akun | 400 (pembuatan hanya untuk `STAFF` atau `ADMIN`) |
| Password tidak memenuhi aturan | 400 pada kolom password |
| Admin mengubah peran atau menonaktifkan dirinya | 409 `CANNOT_CHANGE_SELF` |
| Menurunkan atau menonaktifkan admin aktif terakhir | 409 `LAST_ADMIN` |
| Dua admin saling menurunkan bersamaan hingga tidak tersisa admin | Penguncian transaksi: yang kedua ditolak `LAST_ADMIN` |
| Mengaktifkan akun `PENDING` | 400 `VALIDATION_FAILED` |
| Mengaktifkan anggota `INACTIVE` yang belum pernah terverifikasi | 400 `VALIDATION_FAILED` |
| Menonaktifkan anggota yang punya pinjaman aktif | Diizinkan; pinjaman tetap dapat dikembalikan petugas; denda tetap dapat dilunasi |
| Menonaktifkan petugas yang sedang login | Permintaan berikutnya petugas itu 401; dialihkan ke login |
| Menurunkan petugas menjadi anggota saat sesinya aktif | Permintaan ke fitur petugas berikutnya 403 |
| ID tidak ada | 404 |
| Petugas atau anggota memanggil endpoint | 403 |
| Seed dijalankan berulang | Tidak membuat admin ganda; hanya membuat bila belum ada admin |
| Akun yang dinonaktifkan muncul di riwayat | Tampil dengan lencana Nonaktif |

## 14. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan | Target |
|---|---|---|---|
| NFR-1 | Performa | `GET /admin/users` | ≤ 500 ms p95 |
| NFR-2 | Performa | Endpoint ubah | ≤ 500 ms p95 |
| NFR-3 | Keamanan | Hanya `ADMIN` | Petugas dan anggota mendapat 403 |
| NFR-4 | Konkurensi | Perubahan admin bersamaan | Selalu tersisa minimal satu admin aktif |
| NFR-5 | Konsistensi | Perubahan peran dan status berlaku seketika | Tanpa menunggu token kedaluwarsa |
| NFR-6 | Keamanan | Password disimpan sebagai hash bcrypt dan tidak pernah dikembalikan | 0 password di respons dan log |
| NFR-7 | Integritas data | Tidak ada penghapusan akun | 0 |
| NFR-8 | Aksesibilitas | Tabel dan dialog dapat dipakai dengan keyboard dan layar 360 px | Lolos pemeriksaan manual |
| NFR-9 | Pembatasan | 30 permintaan ubah per menit per admin | Kelebihan 429 |

## 15. Keamanan dan Privasi

| Ancaman | Penanganan |
|---|---|
| Menaikkan hak akses sendiri | Hanya admin; admin tidak dapat mengubah dirinya (BR-4) |
| Pengunci seluruh admin | Aturan admin terakhir dengan transaksi terkunci (BR-5, NFR-4) |
| Melewati verifikasi email lewat jalur admin | Aktivasi `PENDING` tidak diizinkan (BR-6) |
| Kebocoran password awal | Hanya hash tersimpan; tidak dikembalikan atau dicatat di log; disarankan segera diganti lewat Lupa password |
| Penyalahgunaan oleh admin | Tindakan dicatat di log; audit log antarmuka ditunda |
| Menebak ID pengguna | UUID dan 404 seragam |

**Privasi:** data pengguna memuat nama, NIM, dan email; hanya terlihat oleh admin pada fitur ini.

## 16. Pemantauan dan Logging

| Kejadian | Isi log |
|---|---|
| Akun dibuat | ID admin, ID akun baru, peran |
| Peran atau status diubah | ID admin, ID akun, nilai lama dan baru |
| Penolakan | ID admin, kode alasan |

Diperhatikan: perubahan peran admin (kejadian jarang dan sensitif).

## 17. Strategi Pengujian dan Test Case

| Tingkat | Cakupan |
|---|---|
| Unit backend | Matriks perubahan, aturan diri sendiri dan admin terakhir, validasi password dan email |
| Integrasi API | Seluruh endpoint, peran, dampak ke login dan guard |
| Konkurensi | Dua admin saling menurunkan |
| Unit frontend | Dialog, tombol nonaktif beserta alasan |
| Seed | Admin dibuat satu kali |

| ID | Skenario | Hasil yang diharapkan | AC |
|---|---|---|---|
| TC-1 | Buat akun petugas dengan data valid | 201; `STAFF`, `ACTIVE`; dapat login | AC-1 |
| TC-2 | Buat akun dengan email yang sudah dipakai | 409 | AC-2 |
| TC-3 | Buat akun dengan peran `MEMBER` atau password lemah | 400 | AC-2 |
| TC-4 | Daftar umum mencoba membuat petugas | Tidak mungkin; selalu `MEMBER` | AC-3 |
| TC-5 | Ubah peran petugas menjadi admin | 200; berlaku pada permintaan berikutnya | AC-4 |
| TC-6 | Turunkan petugas menjadi anggota saat sesinya aktif | Permintaan fitur petugas berikutnya 403 | AC-4 |
| TC-7 | Nonaktifkan akun saat sesinya aktif | Permintaan berikutnya 401 | AC-4 |
| TC-8 | Admin mengubah peran dan status dirinya | 409 `CANNOT_CHANGE_SELF` | AC-5 |
| TC-9 | Turunkan atau nonaktifkan admin aktif terakhir | 409 `LAST_ADMIN` | AC-6 |
| TC-10 | Dua admin saling menurunkan bersamaan | Tepat satu berhasil; tetap ada satu admin aktif | AC-6 |
| TC-11 | Aktifkan akun `PENDING` | 400 `VALIDATION_FAILED` | AC-7 |
| TC-12 | Aktifkan anggota `INACTIVE` yang belum pernah terverifikasi | 400 `VALIDATION_FAILED` | AC-7 |
| TC-13 | Aktifkan kembali anggota yang dulu terverifikasi | `ACTIVE`; dapat login | AC-8 |
| TC-14 | Nonaktifkan anggota dengan pinjaman aktif dan denda | Pinjaman tetap dapat dikembalikan; denda tetap dapat dilunasi | AC-9 |
| TC-15 | Riwayat setelah akun dinonaktifkan | Tetap tampil dengan lencana Nonaktif; `returnedById` utuh | AC-9 |
| TC-16 | Cari endpoint penghapusan akun | Tidak ada | AC-10 |
| TC-17 | Petugas dan anggota memanggil endpoint | 403 | AC-11 |
| TC-18 | Periksa respons dan log | Tanpa password | AC-12 |
| TC-19 | Jalankan seed dua kali | Satu admin | AC-13 |
| TC-20 | Filter dan cari | Hasil sesuai | AC-14 |
| TC-21 | Ukur waktu respons | Memenuhi NFR-1 dan NFR-2 | AC-15 |

## 18. Acceptance Criteria

| ID | Kriteria | Kebutuhan |
|---|---|---|
| AC-1 | Admin dapat membuat akun petugas atau admin yang langsung aktif | FR-3, BR-2, G-1 |
| AC-2 | Email unik dan password valid wajib | FR-4, FR-14 |
| AC-3 | Pendaftaran umum tidak dapat menghasilkan petugas atau admin | BR-1 |
| AC-4 | Perubahan peran dan status berlaku pada permintaan berikutnya | FR-5, FR-6, FR-11, G-2 |
| AC-5 | Admin tidak dapat mengubah dirinya sendiri | FR-7, BR-4 |
| AC-6 | Admin aktif terakhir tidak dapat diturunkan atau dinonaktifkan, juga pada permintaan bersamaan | FR-8, BR-5, NFR-4, G-3 |
| AC-7 | Admin tidak dapat mengaktifkan akun `PENDING` atau anggota yang belum pernah terverifikasi | FR-9, FR-10, BR-6, G-5 |
| AC-8 | Akun yang pernah terverifikasi dapat diaktifkan kembali | FR-9 |
| AC-9 | Menonaktifkan akun tidak menghilangkan pinjaman, denda, atau jejak | FR-12, FR-13, BR-8, BR-9, G-4 |
| AC-10 | Tidak ada penghapusan akun | BR-7, NFR-7 |
| AC-11 | Hanya `ADMIN` yang dapat mengakses | FR-18, NFR-3, G-6 |
| AC-12 | Password tidak pernah dikembalikan atau dicatat | NFR-6, BR-11 |
| AC-13 | Seed membuat admin pertama satu kali | FR-17 |
| AC-14 | Pencarian dan filter bekerja | FR-1, FR-2 |
| AC-15 | Waktu respons memenuhi target | NFR-1, NFR-2 |

## 19. Definition of Done

- [ ] Semua FR dan NFR terpenuhi, semua AC lolos.
- [ ] Test unit, integrasi, konkurensi, dan frontend lolos.
- [ ] Uji manual TC-1 sampai TC-21 dicatat hasilnya.
- [ ] Seed admin berjalan dari variabel lingkungan dan terdokumentasi.
- [ ] Endpoint terdokumentasi di Swagger.

## 20. Dependensi dan Asumsi

**Dependensi:** F-01 (status `PENDING` dan verifikasi), F-02 (guard memuat akun dari database pada setiap permintaan, peran), F-17 (petugas menetapkan password sendiri), F-15 (kartu anggota).

**Asumsi**
- Jumlah petugas dan admin kecil (kurang dari 20), sehingga satu halaman daftar cukup.
- Admin pertama dibuat lewat seed saat instalasi.
- Penyerahan password awal dilakukan di luar sistem (langsung atau lewat pesan), lalu diganti lewat Lupa password.

## 21. Risiko dan Rilis

| Risiko | Penanganan |
|---|---|
| Password awal dibagikan lewat kanal yang tidak aman | Petunjuk di layar agar segera diganti lewat Lupa password; undangan email ditunda |
| Admin tunggal kehilangan akses | Aturan admin terakhir; pemulihan lewat seed atau akses basis data |
| Petugas dinonaktifkan mengganggu antrean kerja | Penonaktifan hanya mengunci login; data tetap |
| Penyalahgunaan hak admin | Log tindakan; audit log antarmuka ditunda |

**Rilis:** satu tahap, setelah F-02; seed admin harus dijalankan sebelum ada yang masuk.

## 22. Keputusan dan Pertanyaan Terbuka

| ID | Soal | Keputusan |
|---|---|---|
| K-1 | Pembuatan petugas | Admin menetapkan password awal; undangan email ditunda |
| K-2 | Penghapusan akun | Tidak ada; hanya nonaktif |
| K-3 | Aktivasi `PENDING` oleh admin | Tidak diizinkan; hanya lewat verifikasi email |
| K-4 | Admin dan dirinya sendiri | Tidak dapat mengubah peran atau status dirinya |
| K-5 | Admin terakhir | Dilindungi dengan transaksi terkunci |
| K-6 | Perubahan data akun (nama, email, NIM) | Tidak dikerjakan |

Tidak ada pertanyaan terbuka.