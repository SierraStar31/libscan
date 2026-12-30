# Design System — LibScan

**Sistem Peminjaman Buku Mandiri dengan QR Code**
Deliverable 4 dari 5 (Business Process, BPMN, ERD, UI Design, PRD per fitur)

Dokumen ini menjelaskan **aturan visual dan komponen** yang dipakai berulang di seluruh
aplikasi. Ini bukan gambar UI — lihat lampiran UI Design (Figma) untuk wireframe per halaman.
Semua nilai diambil dari kode (`libscan-frontend/app/globals.css` dan `components/`), jadi
dokumen ini harus diperbarui bila token berubah.

---

## 1. Identitas visual

- **Tema:** maroon Universitas Mulia, diturunkan dari merah logo `#DC1D50`, di atas latar
  putih hangat. Fokus pada keterbacaan, ruang kosong yang lapang, dan aksen maroon seperlunya.
- **Kesan:** bersih, editorial (judul pakai serif), ramah untuk mahasiswa.
- **Logo:** `public/image.png` (logo Universitas Mulia). Di atas bidang maroon, logo diberi
  kotak putih (`components/shell/brand-mark.tsx`).

---

## 2. Warna (design tokens)

Semua warna didefinisikan sekali di `app/globals.css` lewat `@theme` Tailwind v4, lalu
dipakai sebagai kelas seperti `bg-brand-700`, `text-ink`, `border-line`.

### 2.1 Brand (maroon)

| Token | Hex | Pemakaian |
|---|---|---|
| `--color-brand-50` | `#fcf3f5` | Latar lembut (hover, tint) |
| `--color-brand-100` | `#f8e1e7` | Latar tint lebih kuat |
| `--color-brand-200` | `#f2c4cf` | Garis/tint |
| `--color-brand-500` | `#dc1d50` | Merah logo (acuan) |
| `--color-brand-600` | `#b31641` | Aksen |
| `--color-brand-700` | `#941033` | **Utama** — tombol primary, cincin fokus, tautan |
| `--color-brand-800` | `#6e0b26` | Hover tombol primary |
| `--color-brand-900` | `#4a0719` | Active tombol primary |

### 2.2 Netral

| Token | Hex | Pemakaian |
|---|---|---|
| `--color-ink` | `#1a1216` | Teks utama |
| `--color-ink-soft` | `#453a3e` | Teks sekunder |
| `--color-muted` | `#6b5f63` | Teks bantuan/placeholder |
| `--color-line` | `#e7e0dc` | Garis/tepi |
| `--color-paper` | `#ffffff` | Latar utama |
| `--color-surface` | `#f7f4f2` | Latar permukaan/alternatif |
| `--color-accent` | `#fff90a` | Kuning logo, hanya penanda tipis |

### 2.3 Status

| Status | Warna | Latar lembut | Pemakaian |
|---|---|---|---|
| Sukses | `--color-success` `#0f7b4f` | `#e7f4ed` | Tersedia, lunas, sukses |
| Peringatan | `--color-warning` `#b45309` | `#fdf2e3` | Dekat jatuh tempo, menunggu |
| Bahaya | `--color-danger` `#b42318` | `#fcebe9` | Terlambat, hilang, galat |
| Info | `--color-info` `#1d4ed8` | `#e9eefb` | Pemberitahuan netral |

Aturan: **tidak** memakai warna status untuk dekorasi. Warna status hanya menandai keadaan.

---

## 3. Tipografi

| Token | Font | Pemakaian |
|---|---|---|
| `--font-sans` | Plus Jakarta Sans (fallback system) | Teks badan, tombol, input |
| `--font-serif` | Instrument Serif | Judul halaman/heading editorial (`font-serif`) |
| `--font-mono` | JetBrains Mono | Kode eksemplar (`BK-000123`), angka |

- Judul memakai `text-wrap: balance`; paragraf `text-wrap: pretty` (dari `globals.css`).
- Ukuran umum: judul halaman `text-2xl` (serif), judul kartu `text-base`/`font-semibold`,
  teks badan `text-sm`, bantuan `text-xs text-muted`.
- Peminjaman memakai font mono untuk kode eksemplar supaya mudah dicocokkan dengan stiker QR.

---

## 4. Radius & jarak

| Token | Nilai | Pemakaian |
|---|---|---|
| `--radius-badge` | `4px` | Badge/lencana status |
| `--radius-field` | `8px` | Input, select, tombol, alert |
| `--radius-card` | `12px` | Kartu, dialog, panel |

- Skala jarak memakai utilitas Tailwind (`gap-2`/`gap-3`/`gap-4`, `p-4`/`p-6`, dsb.).
- Ukuran tombol minimal **44 px** tinggi (`h-11` / `h-12`) agar nyaman disentuh di HP. Berlaku untuk semua kontrol interaktif di seluruh aplikasi, bukan hanya halaman `/scan`; kotak centang memakai baris label setinggi 44 px sebagai area tekan.

---

## 5. Komponen UI (`components/ui/`)

| Komponen | Varian / nada | Keterangan |
|---|---|---|
| `Button` (`button.tsx`) | varian: `primary`, `secondary`, `ghost`, `danger`, `inverse`, `onDark`; ukuran: `sm`/`md`/`lg` | `buttonStyles()` dipakai juga untuk tautan bergaya tombol |
| `Input` (`input.tsx`) | — | Gaya field seragam; mendukung `aria-invalid` |
| `PasswordInput` | — | Input password dengan tombol lihat/sembunyikan |
| `Select`, `Checkbox`, `Textarea` | — | Kontrol form |
| `Field` (`field.tsx`) | — | Label + petunjuk + pesan galat; `describedBy()` untuk `aria-describedby` |
| `Card` (`card.tsx`) | — | `Card`, `CardHeader`, `CardBody` |
| `Badge` (`badge.tsx`) | nada: `neutral`, `brand`, `success`, `warning`, `danger`, `info` | Lencana status kecil |
| `Alert` (`alert.tsx`) | nada: `info`, `success`, `warning`, `danger` | Spanduk pesan; `role="alert"` untuk danger |
| `Dialog` (`dialog.tsx`) | — | Dialog konfirmasi (Escape menutup) |
| `Tabs` (`tab-links`) | — | Tab berbasis tautan (`TabLinks`) |
| `Table` (`table.tsx`) | — | `Table`, `THead`, `TBody`, `TR`, `TH`, `TD` |
| `Pagination` | — | Navigasi halaman tabel/katalog |
| `Skeleton` | — | `Skeleton`, `SkeletonCard`, `PageSkeleton` untuk keadaan memuat |
| `EmptyState`, `ErrorState` | — | Keadaan kosong / galat |
| `Stat` (`stat.tsx`) | nada: `default`, `warning`, `danger`, `brand` | Kartu ringkasan angka di dashboard |

### Ikon (`components/ui/icons.tsx`)

Satu set ikon SVG inline bernama: `book`, `scan`, `loans`, `reservation`, `dashboard`,
`collection`, `returns`, `fines`, `users`, `search`, `menu`, `close`, `chevronDown`,
`check`, `alert`, `plus`, `printer`, `calendar`, `logout`, `arrowLeft`, `clock`, `info`,
`eye`, `eyeOff`.

---

## 6. Komponen domain (`components/domain/`)

Komponen yang dipakai bersama lebih dari satu halaman:

| Komponen | Dipakai di | Keterangan |
|---|---|---|
| `scan-flow.tsx` | `/scan`, `/admin/return` | Pemindai QR (kamera + input kode manual) |
| `return-flow.tsx` | `/admin/return` | Alur pengembalian + hasil (terlambat/ditahan/tersedia) |
| `confirm-form.tsx` | banyak halaman | Dialog konfirmasi aksi |
| `dismissible-banner.tsx` | beberapa halaman | Spanduk peringatan yang bisa ditutup |
| `availability-badge.tsx` | katalog, detail buku | Lencana ketersediaan (Tersedia / Sedang dipinjam / Tidak tersedia) |
| `loan-card.tsx` | `/my-loans` | Kartu pinjaman + lencana jatuh tempo |
| `book-card.tsx` | katalog | Kartu buku |
| `book-form.tsx`, `add-copies.tsx` | `/admin/books*` | Form koleksi & tambah eksemplar |
| `reserve-button.tsx`, `cancel-reservation.tsx` | detail buku, `/my-reservations` | Reservasi |
| `pay-fine-button.tsx`, `mark-lost-button.tsx`, `role-change-button.tsx`, `create-user-button.tsx` | admin | Aksi admin |
| `calendar-link.tsx` | `/my-loans`, `/scan` | Buka pengingat kalender (Apple Calendar / Google Calendar) |
| `print-button.tsx` | `/admin/qr-print` | Tombol cetak stiker |
| `trend-chart.tsx` | `/admin/dashboard` | Grafik tren peminjaman |

---

## 7. Status & warna yang bermakna

| Keadaan | Nada Badge | Contoh teks |
|---|---|---|
| Sisa > 2 hari | `success` | "Sisa 5 hari" |
| Jatuh tempo hari ini / ≤ 2 hari | `warning` | "Jatuh tempo hari ini", "Sisa 2 hari" |
| Terlambat | `danger` | "Terlambat 3 hari" |
| Buku tersedia | `success` | "Tersedia (2 dari 4)" |
| Sedang dipinjam / antre | `warning` | "Sedang dipinjam (antre: 1)" |
| Tidak tersedia | `neutral` | "Tidak tersedia" |
| Denda belum lunas | `danger`/`warning` | "Belum lunas" |
| Pinjaman aktif / status lain | `brand`/`neutral` | sesuai konteks |

Warna mengikuti aturan: **hijau = aman, kuning = perhatian, merah = perlu tindakan**.

---

## 8. Tata letak & navigasi (`components/shell/`)

- `app-shell.tsx` — kerangka aplikasi: nav atas (desktop) + nav bawah (mobile), brand mark.
- `nav-config.ts` — daftar menu per peran:
  - Anggota: Katalog, Pindai, Pinjaman Saya, Reservasi Saya
  - Petugas/Admin: Dashboard, Pengembalian, Pinjaman, Denda, Koleksi (admin: + Kelola Akun)
- `brand-mark.tsx` — logo + nama; mendukung latar gelap (`onDark`).
- Breakpoint mengikuti Tailwind (`sm`/`md`/`lg`). Semua halaman diuji **tidak overflow di 360 px**.
- Toast/pesan sukses memakai `Alert` atau teks status; tidak ada pustaka toast eksternal.

---

## 9. Aksesibilitas

- **Cincin fokus:** `:focus-visible` = `2px solid --color-brand-700`, offset 2 px; di atas
  bidang maroon (`.shell-dark`) berubah menjadi putih.
- **Target sentuh:** tombol minimal 44 px.
- **Kontras:** teks utama `ink` di atas `paper`; status memakai warna + teks (tidak
  mengandalkan warna saja).
- **Keyboard:** semua kontrol bisa dijangkau Tab; dialog menutup dengan Escape.
- **Gerak:** `prefers-reduced-motion` mematikan animasi/transisi.
- **Validasi:** `aria-invalid` + `aria-describedby` pada field yang galat.
- Skrip audit: `npm run audit:360` (overflow 360 px) dan `npm run audit:keyboard`
  (kontrol fokusabel, Escape menutup dialog, cincin fokus terlihat).

---

## 10. Aturan cetak (`@media print`)

Khusus halaman cetak stiker QR (`/admin/qr-print`):

- Ukuran halaman **A4**, margin 10 mm.
- `.no-print` disembunyikan; `.print-sheet` tanpa margin/bayangan.
- `.qr-grid` dipaksa **4 kolom** saat cetak.
- Latar putih.

---

## 11. Konvensi penulisan UI

- Bahasa Indonesia, sapaan "kamu" untuk anggota, nada tenang dan jelas.
- Pesan galat menyebut **penyebab + tindakan** (mis. "Masih ada denda belum lunas. Bayar denda ke petugas.").
- Angka uang: `Rp1.000` (format `id-ID`); tanggal: "21 Desember 2026" (zona WITA).
- Tombol aksi memakai kata kerja: "Pinjam", "Perpanjang", "Tandai hilang", "Lunasi".
- Keadaan kosong selalu punya penjelasan + jalan keluar (mis. tautan ke katalog).

---

## 12. Hubungan dengan dokumen lain

- **UI Design / wireframe:** lampiran Figma (di luar dokumen ini). Design System ini
  mengatur *bagaimana* tampilan dibuat; UI Design menunjukkan *halaman apa* yang ada.
  Daftar halaman ada di `../PRD/indeks-PRD.md §6.3`.
- **PRD:** tiap PRD menyebut kebutuhan tampilan per fitur.
- **Sumber kebenaran kode:** `libscan-frontend/app/globals.css` (token) dan
  `libscan-frontend/components/` (komponen). Bila token/komponen berubah, perbarui dokumen ini.
