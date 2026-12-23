# Dokumen Business Process

**Sistem Peminjaman Buku Mandiri dengan QR Code**
Deliverable 1 dari 5 (Business Process, BPMN, ERD, UI Design, PRD per fitur)

---

## 1. Pendahuluan

### 1.1 Tujuan Dokumen
Dokumen ini menjelaskan proses bisnis perpustakaan kampus sebelum dan sesudah menggunakan sistem peminjaman mandiri berbasis QR Code. Isinya mencakup siapa yang terlibat, bagaimana tiap proses berjalan, aturan yang berlaku, dan keterkaitan antar proses. Dokumen ini menjadi dasar untuk menggambar BPMN, merancang ERD dan UI, serta menulis PRD per fitur.

### 1.2 Ruang Lingkup
Sistem mencakup sirkulasi buku fisik di lingkungan kampus: pendaftaran anggota, pengelolaan koleksi, peminjaman, pengembalian, perpanjangan, reservasi, denda, penanganan buku hilang, dan pengingat jatuh tempo, dan pemulihan password. Sistem tidak mencakup buku digital, perangkat keras tambahan, pembayaran denda online, dan notifikasi WhatsApp atau email pengingat. Email hanya dipakai untuk verifikasi akun, reset password, dan pemberitahuan perubahan password.

### 1.3 Cara Membaca Dokumen
| Kode | Arti |
|---|---|
| P-xx | Proses bisnis |
| BR-xx | Aturan bisnis |
| F-xx | Fitur sistem yang mendukung proses |

## 2. Aktor dan Tanggung Jawab

| Aktor | Peran | Tanggung jawab dalam proses bisnis |
|---|---|---|
| **Anggota** | Mahasiswa kampus (`MEMBER`) | Mendaftar, mencari, meminjam, memperpanjang, mereservasi, dan membayar denda |
| **Petugas** | Penjaga perpustakaan (`STAFF`) | Mengelola koleksi, mengonfirmasi pengembalian, menerima pembayaran denda, menandai buku hilang |
| **Admin** | Pengelola sistem (`ADMIN`) | Semua tanggung jawab petugas, ditambah mengelola akun dan peran |
| **Sistem** | Aplikasi dan proses otomatis | Memvalidasi aturan, mencatat transaksi, menghitung denda, mengirim email verifikasi, reset password, dan pemberitahuan, serta menghanguskan reservasi |

## 3. Proses Saat Ini (As-Is)

Bagian ini menggambarkan proses manual yang umum di perpustakaan konvensional. Sesuaikan dengan kondisi nyata perpustakaan kampusmu jika kamu sudah melakukan observasi.

| Proses | Cara manual | Masalah |
|---|---|---|
| Pendaftaran anggota | Mengisi formulir atau data diinput petugas | Memakan waktu petugas, data tersebar di catatan terpisah |
| Peminjaman | Anggota membawa buku ke meja, petugas mencatat di register atau spreadsheet beserta tanggal kembali | Antrean, salah catat, beban kerja petugas |
| Pengembalian | Petugas mencari catatan pinjaman lalu mencoret atau memperbarui | Pencarian lambat, catatan bisa tertinggal |
| Perpanjangan | Anggota datang atau menghubungi petugas | Harus datang hanya untuk memperpanjang |
| Reservasi | Tidak ada, atau lisan | Anggota harus bolak-balik mengecek buku populer |
| Denda | Dihitung manual saat pengembalian | Rawan salah hitung, lupa menagih, dan sengketa |
| Buku hilang | Dicatat manual, penggantian tidak seragam | Tidak ada acuan nilai denda yang jelas |
| Pemantauan | Rekap manual dari catatan | Sulit mengetahui buku mana yang sedang dipinjam, terlambat, atau paling dicari |
| Lupa password | Meminta bantuan pengelola untuk mengubah data secara manual | Pengguna terkunci sampai dibantu |

## 4. Proses yang Diusulkan (To-Be)

### 4.1 Peta Proses

| ID | Proses | Aktor utama | Fitur | Kategori | Prioritas |
|---|---|---|---|---|---|
| P-01 | Registrasi dan verifikasi akun | Anggota, Sistem | F-01 | Pendukung | Inti |
| P-02 | Login | Semua | F-02 | Pendukung | Inti |
| P-03 | Pengelolaan koleksi dan pembuatan QR | Petugas, Sistem | F-10, F-11 | Pendukung | Inti |
| P-04 | Peminjaman mandiri | Anggota, Sistem | F-04 | Inti | Inti |
| P-05 | Pengembalian | Petugas, Anggota, Sistem | F-05 | Inti | Inti |
| P-06 | Perpanjangan | Anggota, Sistem | F-06 | Inti | Inti |
| P-07 | Reservasi | Anggota, Sistem | F-08 | Inti | Tambahan |
| P-08 | Pembayaran denda | Petugas, Anggota | F-13 | Inti | Penting |
| P-09 | Pengingat jatuh tempo | Anggota, Sistem | F-09 | Pendukung | Tambahan |
| P-10 | Penghangusan reservasi | Sistem | - | Otomatis | Tambahan |
| P-11 | Pengelolaan akun dan peran | Admin | F-16 | Pendukung | Penting |
| P-12 | Penanganan buku hilang | Petugas, Anggota, Sistem | F-14 | Inti | Penting |
| P-13 | Lupa password | Pengguna, Sistem | F-17 | Pendukung | Penting |

Fitur pemantauan (F-03 katalog, F-07 pinjaman dan denda saya, F-12 pantau pinjaman, F-15 dashboard) mendukung proses di atas dan tidak berdiri sebagai proses tersendiri.

### 4.2 Perbandingan As-Is dan To-Be

| Masalah saat ini | Solusi pada sistem | Proses |
|---|---|---|
| Antrean di meja petugas | Anggota meminjam sendiri dengan scan QR | P-04 |
| Salah catat peminjaman | Pencatatan otomatis oleh sistem | P-04, P-05 |
| Denda salah hitung | Denda dihitung otomatis dari jatuh tempo dan tarif | P-05 |
| Harus datang untuk memperpanjang | Perpanjangan dari HP | P-06 |
| Buku populer selalu habis | Antrean reservasi | P-07 |
| Anggota lupa jatuh tempo | Label peringatan di aplikasi dan pengingat kalender | P-09 |
| Nilai penggantian buku hilang tidak jelas | Denda sebesar harga buku | P-12 |
| Sulit memantau sirkulasi | Daftar pinjaman, filter terlambat, dan dashboard | F-12, F-15 |
| Pengguna terkunci karena lupa password | Reset sendiri lewat link di email | P-13 |

## 5. Detail Proses

### P-01 Registrasi dan Verifikasi Akun
- **Tujuan:** Calon anggota mendapat akun aktif tanpa perlu ke perpustakaan, dengan identitas yang terbukti lewat email kampus.
- **Aktor:** Calon anggota, Sistem
- **Pemicu:** Calon anggota membuka halaman daftar.
- **Prasyarat:** Calon anggota memiliki NIM dan email kampus yang aktif.
- **Input:** NIM, email kampus, nama, password.

**Langkah**
1. **Calon anggota** mengisi form pendaftaran.
2. **Sistem** memvalidasi format data, memastikan email berbentuk `NIM@students.universitasmulia.ac.id` (BR-15), dan memastikan NIM serta email belum dipakai akun lain.
3. **Sistem** membuat akun berperan `MEMBER` dengan status `PENDING`, membuat token verifikasi (berlaku 24 jam), lalu mengirim link ke email kampus.
4. **Calon anggota** membuka email, mengklik link, lalu halaman web mengirim permintaan verifikasi (`POST`) agar pemindai tautan email tidak menghabiskan token.
5. **Sistem** memeriksa token. Jika valid dan belum kedaluwarsa, status akun menjadi `ACTIVE` dan pengguna diarahkan ke halaman login.

**Keputusan:** Data valid? Domain email sesuai? NIM dan email belum terdaftar? Token valid dan belum kedaluwarsa?

**Pengecualian**
- Email tidak sesuai pola, atau NIM/email sudah dipakai akun aktif atau nonaktif: pendaftaran ditolak dengan pesan alasan.
- Pendaftaran ulang untuk akun yang masih `PENDING`: nama dan password akun tersebut diperbarui, tanpa membuat akun baru.
- Link kedaluwarsa atau email tidak diterima: calon anggota meminta kirim ulang (maksimal 3 kali per jam, jeda 60 detik), sistem membuat token baru dan mencabut yang lama.

**Output:** Akun `ACTIVE` dan anggota bisa login.
**Aturan terkait:** BR-15

### P-02 Login
- **Tujuan:** Memastikan hanya pengguna terdaftar yang masuk dan tiap orang hanya mengakses fitur sesuai perannya.
- **Aktor:** Pengguna, Sistem
- **Pemicu:** Pengguna membuka halaman login.
- **Input:** NIM atau email, dan password.

**Langkah**
1. **Pengguna** memasukkan NIM atau email beserta password.
2. **Sistem** memeriksa kredensial terlebih dahulu, lalu status akun. Status hanya diungkap bila password benar.
3. **Sistem** menerbitkan token sesi (JWT, berlaku 8 jam) bila benar dan akun `ACTIVE`.
4. **Sistem** mengarahkan pengguna ke halaman sesuai perannya.

**Keputusan:** Kredensial benar? Akun berstatus `ACTIVE`?

**Pengecualian**
- Kredensial salah: pesan kesalahan umum, tanpa menyebut bagian mana yang salah.
- Percobaan gagal dibatasi: 5 kali per 15 menit per identitas dan 10 kali per menit per IP.
- Lupa password: pengguna memilih tautan **Lupa password?** (P-13).
- Akun `PENDING`: ditolak dengan tombol kirim ulang link verifikasi.
- Akun `INACTIVE`: ditolak dengan pesan akun dinonaktifkan.

**Output:** Sesi login atau penolakan.

### P-03 Pengelolaan Koleksi dan Pembuatan QR
- **Tujuan:** Menghubungkan buku fisik dengan datanya di sistem.
- **Aktor:** Petugas, Sistem
- **Pemicu:** Ada buku baru yang masuk koleksi.
- **Input:** Judul, penulis, kategori, harga buku, jumlah eksemplar.

**Langkah**
1. **Petugas** menambah data judul buku (judul, penulis, kategori, harga).
2. **Petugas** menambah eksemplar fisik untuk judul tersebut.
3. **Sistem** membuat kode unik eksemplar (contoh `BK-000123`) dan gambar QR-nya.
4. **Petugas** mencetak QR sebagai stiker, menempelkannya pada buku, dan menandainya sudah dicetak.
5. **Sistem**, bila judul memiliki antrean `WAITING`, langsung menahan eksemplar baru untuk antrean pertama.

**Pengecualian**
- Petugas mengubah atau menghapus judul yang sudah punya riwayat pinjaman: penghapusan hanya menyembunyikan data (BR-12), tidak menghapus permanen. Penyembunyian ditolak bila masih ada eksemplar dipinjam atau ditahan, atau ada reservasi aktif.

**Output:** Eksemplar terdaftar dengan status `AVAILABLE` dan siap dipinjam, atau `RESERVED` bila ada antrean.
**Aturan terkait:** BR-12

### P-04 Peminjaman Mandiri
- **Tujuan:** Anggota meminjam buku tanpa mengantre di meja petugas.
- **Aktor:** Anggota, Sistem
- **Pemicu:** Anggota memilih buku fisik di rak dan membuka halaman Scan.
- **Prasyarat:** Anggota sudah login dan akunnya `ACTIVE`.
- **Input:** Kode eksemplar hasil pemindaian QR.

**Langkah**
1. **Anggota** mengarahkan kamera HP ke QR pada buku.
2. **Sistem** membaca kode, mencari eksemplar, dan memeriksa syarat meminjam (BR-05). Jika eksemplar `RESERVED`, sistem memeriksa apakah anggota pemilik reservasinya (BR-10).
3. **Sistem** menampilkan pratinjau buku beserta jatuh tempo, atau alasan penolakan. Pada tahap ini belum ada data yang dicatat.
4. **Anggota** menekan **Pinjam**.
5. **Sistem**, dalam satu transaksi, memeriksa ulang syarat, membuat pinjaman `ACTIVE`, dan mengubah eksemplar menjadi `BORROWED`. Jika berasal dari reservasi, reservasi menjadi `FULFILLED`.
6. **Sistem** menampilkan bukti peminjaman dan tanggal jatuh tempo.

**Keputusan**
- Kode dikenal?
- Eksemplar tersedia, atau ditahan untuk anggota ini?
- Anggota punya denda belum lunas?
- Anggota punya pinjaman yang sudah lewat jatuh tempo?
- Jumlah pinjaman aktif sudah mencapai batas?
- Anggota sedang meminjam eksemplar lain dari judul yang sama?

**Pengecualian**
- Kamera tidak bisa dipakai: anggota mengetik kode eksemplar secara manual.
- Kode tidak dikenal: pesan "buku tidak ditemukan".
- Eksemplar sedang dipinjam: pesan tidak tersedia, dengan tautan ke reservasi untuk judul itu.
- Eksemplar ditahan untuk anggota lain: pesan sedang ditahan.
- Ada denda atau pinjaman terlambat: ditolak dengan alasan dan arahan ke petugas.
- Dua anggota memindai eksemplar yang sama hampir bersamaan: hanya yang pertama diproses, yang kedua mendapat pesan tidak tersedia.

**Output:** Pinjaman tercatat atau penolakan dengan alasan yang jelas.
**Aturan terkait:** BR-01, BR-02, BR-05, BR-10, BR-16

### P-05 Pengembalian
- **Tujuan:** Mencatat kembalinya buku secara akurat dan menghitung denda tanpa salah hitung.
- **Aktor:** Anggota, Petugas, Sistem
- **Pemicu:** Anggota menyerahkan buku fisik ke petugas.
- **Input:** Kode eksemplar hasil pemindaian QR oleh petugas.

**Langkah**
1. **Anggota** menyerahkan buku ke petugas.
2. **Petugas** memindai QR buku di halaman pengembalian.
3. **Sistem** mencari pinjaman aktif untuk eksemplar tersebut.
4. **Sistem** mengisi waktu kembali, mengubah status pinjaman menjadi `RETURNED`, dan mencatat petugas yang mengonfirmasi.
5. **Sistem** memeriksa keterlambatan. Jika waktu kembali melewati jatuh tempo, sistem membuat denda bertipe `LATE` sebesar hari terlambat x tarif per hari. Hari terlambat dihitung dari selisih tanggal kalender zona waktu kampus.
6. **Sistem** memeriksa antrean reservasi untuk judul tersebut. Jika ada, eksemplar menjadi `RESERVED` dan reservasi `WAITING` tertua menjadi `READY` dengan batas ambil sampai pukul 23.59 pada hari ke-2. Jika tidak ada, eksemplar menjadi `AVAILABLE`.
7. **Petugas** menginformasikan ke anggota bila ada denda.

**Keputusan:** Ada pinjaman aktif untuk eksemplar ini? Terlambat? Ada antrean reservasi?

**Pengecualian**
- Eksemplar tidak punya pinjaman aktif: pesan "buku tidak sedang dipinjam".
- Kamera bermasalah: petugas mengetik kode manual.

**Output:** Pinjaman selesai, denda tercatat bila terlambat, dan buku tersedia atau ditahan untuk antrean.
**Aturan terkait:** BR-04, BR-07, BR-11

### P-06 Perpanjangan
- **Tujuan:** Memberi kelonggaran bagi anggota yang belum selesai membaca, tanpa datang ke perpustakaan.
- **Aktor:** Anggota, Sistem
- **Pemicu:** Anggota menekan Perpanjang pada pinjaman aktif.
- **Prasyarat:** Pinjaman berstatus `ACTIVE`.

**Langkah**
1. **Anggota** membuka halaman Pinjaman Saya dan menekan Perpanjang.
2. **Sistem** memeriksa: pinjaman masih aktif, belum melewati hari jatuh tempo, belum pernah diperpanjang, dan tidak ada reservasi `WAITING` untuk judul tersebut.
3. **Sistem** menambah 7 hari dari jatuh tempo lama dan menaikkan hitungan perpanjangan.
4. **Sistem** menampilkan jatuh tempo baru.

**Keputusan:** Aktif? Belum jatuh tempo? Batas perpanjangan belum tercapai? Tidak ada antrean reservasi?

**Pengecualian:** Salah satu syarat tidak terpenuhi, sistem menolak dan menyebut alasannya.

**Output:** Jatuh tempo baru atau penolakan.
**Aturan terkait:** BR-03, BR-13

### P-07 Reservasi
- **Tujuan:** Anggota mendapat giliran untuk buku yang sedang dipinjam orang lain.
- **Aktor:** Anggota, Sistem
- **Pemicu:** Anggota membuka detail judul yang semua eksemplarnya tidak tersedia.

**Langkah**
1. **Anggota** menekan Reservasi pada judul tersebut.
2. **Sistem** memeriksa BR-06, BR-08, BR-09, dan BR-17, lalu membuat reservasi berstatus `WAITING`.
3. Saat ada eksemplar dikembalikan (P-05), **Sistem** mengubah reservasi tertua menjadi `READY`, menahan eksemplar tersebut, dan mengisi batas ambil sampai pukul 23.59 pada hari ke-2.
4. **Anggota** melihat statusnya di halaman Reservasi Saya, lalu memindai eksemplar yang ditahan untuk meminjam (P-04). Reservasi menjadi `FULFILLED`.
5. Jika anggota tidak mengambil sampai batas ambil, **Sistem** menghanguskan reservasi (P-10).

**Keputusan:** Semua eksemplar tidak tersedia? Batas reservasi belum tercapai? Belum ada reservasi aktif untuk judul ini oleh anggota yang sama?

**Pengecualian**
- Anggota membatalkan reservasi: status `CANCELLED`, dan bila sudah `READY`, eksemplar diteruskan ke antrean berikutnya atau kembali `AVAILABLE`.
- Anggota mencoba mereservasi judul yang sedang ia pinjam: ditolak.
- Anggota punya denda belum lunas atau pinjaman terlambat: ditolak.
- Eksemplar yang ditahan dinyatakan hilang: reservasi `READY` kembali `WAITING` pada posisi semula.
- Batas ambil sudah lewat tetapi belum diproses: anggota tidak lagi berhak atas eksemplar.

**Output:** Reservasi tercatat dan terpenuhi, dibatalkan, atau hangus.
**Aturan terkait:** BR-06 sampai BR-10, BR-17

### P-08 Pembayaran Denda
- **Tujuan:** Mencatat pelunasan denda agar anggota bisa meminjam lagi.
- **Aktor:** Anggota, Petugas, Sistem
- **Pemicu:** Anggota membayar denda secara langsung ke petugas.
- **Prasyarat:** Ada denda belum lunas atas nama anggota.

**Langkah**
1. **Anggota** membayar tunai ke petugas.
2. **Petugas** mencari anggota (NIM atau nama) di daftar denda belum lunas.
3. **Petugas** menekan Tandai Lunas untuk satu denda, atau melunasi seluruh denda anggota sekaligus. Catatan bersifat opsional.
4. **Sistem** mengubah status denda menjadi lunas dan mencatat waktu pelunasan serta petugas penerima.

**Pengecualian:** Pelunasan harus penuh. Pembayaran sebagian tidak dicatat pada versi ini.

**Output:** Denda lunas dan anggota kembali memenuhi syarat meminjam.
**Aturan terkait:** BR-05

### P-09 Pengingat Jatuh Tempo
- **Tujuan:** Mengingatkan anggota soal jatuh tempo lewat aplikasi kalender di perangkatnya sendiri.
- **Aktor:** Anggota, Sistem
- **Pemicu:** Anggota menekan Tambah ke Kalender pada pinjaman aktif.

**Langkah**
1. **Anggota** menekan Tambah ke Kalender.
2. **Sistem** membuka aplikasi kalender bawaan perangkat (Apple Calendar di iPhone/iPad, Google Calendar di Android) dengan acara berisi judul buku, pukul 09.00 pada tanggal jatuh tempo, dan alarm 1 hari sebelumnya. Tidak ada langkah mengunduh berkas `.ics`.
3. **Anggota** menyimpan acara di kalender perangkatnya.
4. **Sistem** menandai pinjaman di aplikasi: kuning bila sisa 0 sampai 2 hari, merah bila sudah lewat jatuh tempo.

**Pengecualian**
- Pinjaman diperpanjang: anggota menambahkan ulang untuk memperbarui acara.
- Alarm kalender berbeda antar perangkat: label kuning dan merah di aplikasi menjadi pengingat cadangan.

**Output:** Acara jatuh tempo tersimpan di kalender anggota.

### P-10 Penghangusan Reservasi (Otomatis)
- **Tujuan:** Mencegah buku ditahan terlalu lama oleh anggota yang tidak mengambilnya.
- **Aktor:** Sistem
- **Pemicu:** Penjadwalan otomatis setiap 15 menit.

**Langkah**
1. **Sistem** mencari reservasi `READY` yang melewati batas ambil.
2. **Sistem** mengubahnya menjadi `EXPIRED`.
3. **Sistem** meneruskan eksemplar ke reservasi `WAITING` berikutnya (menjadi `READY` dengan batas ambil baru), atau mengembalikan statusnya menjadi `AVAILABLE` bila tidak ada antrean.

**Catatan:** Status terlambat pada pinjaman tidak disimpan. Pinjaman dianggap terlambat bila berstatus `ACTIVE` dan jatuh temponya sudah lewat, dihitung saat data diambil.

**Output:** Antrean reservasi tetap bergerak.
**Aturan terkait:** BR-07

### P-11 Pengelolaan Akun dan Peran
- **Tujuan:** Mengendalikan siapa yang punya akses lebih.
- **Aktor:** Admin
- **Pemicu:** Ada petugas baru, perubahan peran, atau akun yang perlu dinonaktifkan.

**Langkah**
1. **Admin** membuat akun petugas dengan data dan password awal. Akun langsung `ACTIVE`.
2. **Admin** dapat mengubah peran akun atau menonaktifkan akun (`INACTIVE`).
3. **Sistem** menolak bila admin mengubah dirinya sendiri, bila perubahan menghilangkan admin aktif terakhir, atau bila akun `PENDING` hendak diaktifkan (BR-19).

**Pengecualian:** Pendaftaran umum tidak pernah bisa menentukan peran, sehingga akun petugas dan admin hanya dibuat lewat proses ini atau lewat data awal (seed) untuk admin pertama. Akun tidak pernah dihapus, hanya dinonaktifkan.

**Output:** Akun dengan peran sesuai.

### P-12 Penanganan Buku Hilang
- **Tujuan:** Mencatat kehilangan buku dan menagih penggantian dengan nilai yang jelas.
- **Aktor:** Anggota, Petugas, Sistem
- **Pemicu:** Anggota melaporkan ke petugas bahwa buku pinjamannya hilang.
- **Prasyarat:** Ada pinjaman `ACTIVE` untuk eksemplar tersebut.

**Langkah**
1. **Anggota** melaporkan kehilangan ke petugas.
2. **Petugas** membuka pinjaman tersebut, menekan Tandai Hilang, dan mencentang konfirmasi.
3. **Sistem** mengubah status pinjaman dan eksemplar menjadi `LOST`, serta mencatat petugas dan waktunya.
4. **Sistem** membuat denda bertipe `LOST` sebesar harga buku.
5. **Anggota** membayar denda ke petugas (P-08).

**Pengecualian:** Buku yang ditemukan kembali setelah dinyatakan hilang tidak ditangani pada versi ini.

**Output:** Eksemplar keluar dari peredaran, kerugian tercatat sebagai denda, dan anggota tidak bisa meminjam sampai denda lunas.
**Aturan terkait:** BR-05, BR-14

### P-13 Lupa Password
- **Tujuan:** Pengguna memulihkan akses akunnya sendiri dengan aman.
- **Aktor:** Pengguna, Sistem
- **Pemicu:** Pengguna memilih Lupa password? di halaman login.
- **Prasyarat:** Pengguna masih dapat membuka email akunnya.
- **Input:** NIM atau email, lalu password baru.

**Langkah**
1. **Pengguna** memasukkan NIM atau email.
2. **Sistem** menampilkan pesan yang sama untuk semua keadaan, tanpa memberi tahu apakah akun ada.
3. **Sistem**, bila akun `ACTIVE` dan belum melampaui batas permintaan, membuat token reset (berlaku 1 jam, sekali pakai), mencabut token lama, dan mengirim link ke email akun.
4. **Pengguna** membuka link.
5. **Sistem** memeriksa token sebelum menampilkan form password baru.
6. **Pengguna** mengisi password baru dan konfirmasinya.
7. **Sistem**, dalam satu transaksi, mengganti password, mencatat waktu penggantian, dan menandai token terpakai.
8. **Sistem** mengakhiri semua sesi lama, mengirim email pemberitahuan, lalu mengarahkan pengguna ke halaman login.

**Keputusan:** Akun `ACTIVE`? Batas permintaan belum terlampaui? Token valid? Password memenuhi aturan dan berbeda dari yang lama?

**Pengecualian**
- Akun `PENDING`: yang dikirim adalah link verifikasi, bukan link reset.
- Akun `INACTIVE` atau tidak terdaftar: tidak ada email yang dikirim.
- Token kedaluwarsa, sudah dipakai, atau tidak valid: pengguna diminta mengajukan link baru.
- Password baru terlalu lemah atau sama dengan yang lama: ditolak, token masih dapat dipakai.

**Output:** Password baru aktif dan sesi lama tidak berlaku.
**Aturan terkait:** BR-18

## 6. Aturan Bisnis

Nilai berikut adalah nilai awal dan disimpan di satu tempat konfigurasi agar mudah diubah.

| Kode | Aturan | Nilai contoh |
|---|---|---|
| BR-01 | Lama peminjaman, jatuh tempo pukul 23.59 zona waktu kampus | 7 hari |
| BR-02 | Batas pinjaman aktif per anggota | 3 buku |
| BR-03 | Perpanjangan: 1 kali, hanya sebelum jatuh tempo, menambah 7 hari dari jatuh tempo lama | - |
| BR-04 | Denda keterlambatan | Rp1.000 per hari per buku |
| BR-05 | Syarat meminjam: akun aktif, eksemplar tersedia atau ditahan untuk anggota itu, tidak ada denda belum lunas, tidak ada pinjaman lewat jatuh tempo, batas pinjaman belum tercapai, tidak sedang meminjam judul yang sama | - |
| BR-06 | Reservasi hanya untuk judul yang semua eksemplarnya tidak tersedia | - |
| BR-07 | Masa tahan reservasi setelah buku dikembalikan | 2 hari |
| BR-08 | Batas reservasi aktif per anggota | 2 reservasi |
| BR-09 | Satu reservasi aktif per judul per anggota, dan tidak boleh mereservasi judul yang sedang dipinjam sendiri | - |
| BR-10 | Eksemplar yang ditahan hanya boleh dipinjam oleh pemilik reservasinya | - |
| BR-11 | Pengembalian hanya sah jika dikonfirmasi petugas | - |
| BR-12 | Buku yang sudah punya riwayat pinjaman tidak dihapus permanen | - |
| BR-13 | Perpanjangan ditolak jika ada reservasi menunggu untuk judul tersebut | - |
| BR-14 | Denda buku hilang sebesar harga buku, tanpa tambahan denda keterlambatan | Harga buku |
| BR-15 | Akun aktif setelah link verifikasi di email kampus diklik, dan email harus berbentuk `NIM@students.universitasmulia.ac.id` | - |
| BR-16 | Satu anggota hanya boleh meminjam satu eksemplar dari judul yang sama | 1 eksemplar |
| BR-17 | Anggota dengan denda belum lunas atau pinjaman terlambat tidak boleh membuat reservasi | - |
| BR-18 | Token reset password berlaku terbatas, sekali pakai, dan sesi lama berakhir setelah password diganti | 1 jam |
| BR-19 | Admin tidak dapat mengubah peran atau status dirinya, dan selalu ada minimal satu admin aktif | - |

## 7. Keterkaitan Antar Proses

| Proses | Bergantung pada | Memicu |
|---|---|---|
| P-01 Registrasi | - | P-02 |
| P-02 Login | P-01 atau P-11 | Proses lain yang memerlukan login, P-13 bila lupa password |
| P-03 Koleksi | P-02 (petugas) | P-04, P-07 |
| P-04 Peminjaman | P-02, P-03, dan P-08 bila ada denda | P-05, P-06, P-09 |
| P-05 Pengembalian | P-04 | P-07 (reservasi menjadi `READY`), P-08 (bila ada denda) |
| P-06 Perpanjangan | P-04 | P-09 (tambah ulang kalender) |
| P-07 Reservasi | P-03, P-05 | P-04, P-10 |
| P-08 Pembayaran denda | P-05 atau P-12 | P-04 (anggota boleh meminjam lagi) |
| P-09 Pengingat | P-04 | - |
| P-10 Penghangusan | P-07 | P-07 (antrean berikutnya) |
| P-11 Kelola akun | P-02 (admin) | P-02 |
| P-12 Buku hilang | P-04 | P-08 |
| P-13 Lupa password | P-01 atau P-11 (akun sudah ada) | P-02 |

## 8. Asumsi dan Batasan

- Semua mahasiswa memiliki email kampus dan domainnya diketahui (`students.universitasmulia.ac.id`, disimpan di konfigurasi). Pola email `NIM@domain` perlu dikonfirmasi ke pihak kampus.
- Zona waktu kampus yang dipakai adalah WITA (perlu dikonfirmasi).
- Pengguna yang kehilangan akses email tidak dapat memulihkan password secara mandiri.
- Pembayaran denda hanya dicatat oleh petugas, tidak ada pembayaran online dan tidak ada pembayaran sebagian.
- QR pada stiker bersifat statis, sehingga sistem tidak bisa memastikan anggota memegang buku saat memindai. Mitigasi di luar sistem: petugas memeriksa buku di pintu keluar.
- Pengembalian dikonfirmasi petugas agar anggota tidak bisa "mengembalikan" buku yang masih dibawa.
- Kamera browser hanya berjalan di HTTPS atau `localhost`.
- File kalender bersifat statis dan perilaku alarmnya bergantung pada aplikasi kalender perangkat.
- Denda buku hilang memakai harga buku saja, dan penanganan buku yang ditemukan kembali belum termasuk.