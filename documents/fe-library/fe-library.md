# FE Library — Panduan Pustaka Frontend

Dokumen ini menjelaskan pustaka pendukung yang dipakai di `libscan-frontend`: **Zod**,
**React Hook Form**, **Axios**, **useDebounce**, dan **preset** (shadcn/ui + preset
warna). Tujuannya agar pola pemakaiannya seragam di seluruh halaman.

> Status saat ini: proyek masih memakai Server Action (`useActionState`) dan `fetch`
> manual. Pustaka di bawah ini adalah arahan untuk pengembangan berikutnya. Jangan
> memasangnya sebelum dibutuhkan — lihat §6.

## 1. Peta cepat

| Pustaka | Untuk apa | Dipasang? |
|---|---|---|
| `zod` | Skema validasi tunggal untuk form dan server action | Belum |
| `react-hook-form` | State form, error, submit | Belum |
| `axios` | Klien HTTP dari komponen client | Belum |
| `useDebounce` | Menunda nilai input (pencarian, filter) | Belum (custom hook) |
| preset shadcn/ui | Token warna + komponen dasar | Belum (lihat §5) |

## 2. Zod

Satu skema dipakai di dua sisi: validasi di form (client) dan di server action /
service (server). Jangan menulis aturan validasi dua kali.

Aturan penulisan:

- Pesan galat berbahasa Indonesia, menyebut **penyebab + tindakan**
  (`design-system.md §11`), mis. `"NIM harus 7 digit angka"`.
- Kumpulkan pesan per field agar bisa dipetakan ke `Field` (`components/ui/field.tsx`).
- Normalisasi (trim, lowercase email) dilakukan di skema lewat `.transform()`.

Contoh (`lib/schemas/book.ts`):

```ts
import { z } from "zod";

export const bookSchema = z.object({
  title: z.string().trim().min(1, "Judul wajib diisi").max(200, "Judul maksimal 200 karakter"),
  author: z.string().trim().min(1, "Penulis wajib diisi"),
  category: z.string().trim().min(1, "Kategori wajib dipilih"),
  price: z.coerce
    .number({ message: "Harga harus berupa angka" })
    .int("Harga harus bilangan bulat")
    .min(0, "Harga tidak boleh negatif"),
  isbn: z.string().trim().optional().or(z.literal("")),
});

export type BookInput = z.infer<typeof bookSchema>;
```

Aturan NIM / email kampus / password yang sudah ada di `lib/validation.ts` sebaiknya
dipindahkan ke skema Zod saat pustaka ini dipasang, lalu fungsi lama memanggil skema
tersebut supaya tidak ada dua sumber kebenaran.

## 3. React Hook Form

Dipakai di komponen client (`"use client"`). Pasangkan dengan `zodResolver` agar
skema Zod langsung menjadi validasi form.

```tsx
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { bookSchema, type BookInput } from "@/lib/schemas/book";
import { Button } from "@/components/ui/button";
import { describedBy, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function BookForm() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BookInput>({
    resolver: zodResolver(bookSchema),
    defaultValues: { title: "", author: "", category: "", price: 0, isbn: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    // panggil server action atau axios di sini
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <Field id="title" label="Judul" error={errors.title?.message}>
        <Input
          id="title"
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={describedBy("title", undefined, errors.title?.message)}
          {...register("title")}
        />
      </Field>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Menyimpan…" : "Simpan"}
      </Button>
    </form>
  );
}
```

Ketentuan:

- Selalu pakai `Field` + `describedBy` dari `components/ui/field.tsx` agar label,
  hint, dan error konsisten dan terbaca pembaca layar.
- `noValidate` pada `<form>` supaya pesan validasi berasal dari Zod, bukan browser.
- Fokus ke field pertama yang error setelah submit gagal (lihat pola di
  `app/(auth)/register/register-form.tsx`).
- Tombol submit menampilkan status `isSubmitting`, bukan `disabled` saja.

## 4. Axios

Dipakai **hanya di komponen client** untuk memanggil backend NestJS
(`libscan-frontend/lib/api.ts` menyediakan `BACKEND_URL` dan `backendPath`). Data awal
halaman tetap diambil di Server Component lewat `fetch`/service di `lib/queries`.

Buat satu instance bersama (`lib/http.ts`) agar `baseURL`, timeout, dan penanganan
error seragam:

```ts
import axios from "axios";
import { BACKEND_URL } from "@/lib/api";

export const http = axios.create({
  baseURL: BACKEND_URL,
  timeout: 15_000,
  headers: { "Content-Type": "application/json" },
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    // Normalisasi pesan agar bisa ditampilkan lewat Alert (tone="danger")
    const message =
      error.response?.data?.message ??
      (error.code === "ECONNABORTED"
        ? "Server tidak merespons. Coba lagi."
        : "Terjadi kendala koneksi. Coba lagi.");
    return Promise.reject(new Error(Array.isArray(message) ? message.join(", ") : message));
  },
);
```

Ketentuan:

- Jangan memanggil `axios` langsung di komponen — bungkus di `lib/services/*`.
- Jangan menyimpan token di `localStorage`; autentikasi memakai cookie sesi yang
  sudah ada.
- Tampilkan error lewat `Alert` (`tone="danger"`) dengan pesan penyebab + tindakan.
- Untuk aksi yang mengubah data, tampilkan status pending dan cegah klik ganda.

## 5. useDebounce

Hook kecil untuk menunda nilai yang sering berubah — terutama input pencarian katalog
dan filter. Simpan di `lib/use-debounce.ts`.

```ts
"use client";

import { useEffect, useState } from "react";

export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
```

Contoh pemakaian (pencarian katalog):

```tsx
const [query, setQuery] = useState("");
const debouncedQuery = useDebounce(query, 300);

useEffect(() => {
  // fetch katalog memakai debouncedQuery
}, [debouncedQuery]);
```

Ketentuan:

- Delay bawaan 300 ms; naikkan hanya bila perlu.
- Jangan memakai debounce untuk validasi form (itu tugas React Hook Form + Zod).
- Selalu bersihkan timer di `return` agar tidak ada pembaruan state setelah unmount.

## 6. Preset shadcn/ui & warna merah

Preset shadcn/ui dipakai sebagai sumber komponen dasar dan token warna. **Warna merah
preset tidak dipakai apa adanya** — harus disesuaikan dengan design system LibScan
(`documents/design-system/design-system.md §2`).

### 6.1 Memasang (saat dibutuhkan)

```bash
# di dalam libscan-frontend/
npx shadcn@latest init --preset bieS2ypUo --template next
```

Perintah ini membuat app Next.js baru. Bila dijalankan di `libscan-frontend`, hentikan
dan jalankan di folder terpisah, lalu salin hanya komponen yang dibutuhkan ke
`components/ui/`. Jangan menimpa `app/globals.css` dan `components/ui/*` yang sudah
ada tanpa memeriksa dampaknya.

### 6.2 Menyesuaikan warna merah

Ganti seluruh token merah/maroon preset dengan token brand LibScan. Acuan warna ada di
`app/globals.css` (`@theme`):

| Peran preset | Token LibScan | Hex |
|---|---|---|
| primary (merah utama) | `--color-brand-700` | `#941033` |
| primary hover | `--color-brand-800` | `#6e0b26` |
| primary active | `--color-brand-900` | `#4a0719` |
| primary tint / soft | `--color-brand-50` | `#fcf3f5` |
| primary tint kuat | `--color-brand-100` | `#f8e1e7` |
| garis / border tint | `--color-brand-200` | `#f2c4cf` |
| merah logo (acuan) | `--color-brand-500` | `#dc1d50` |
| aksen | `--color-brand-600` | `#b31641` |
| destructive / danger | `--color-danger` | `#b42318` |
| destructive soft | `--color-danger-soft` | `#fcebe9` |
| ring / fokus | `--color-brand-700` | `#941033` |
| teks utama | `--color-ink` | `#1a1216` |

Yang perlu diubah saat menyalin preset:

1. Semua `--primary`, `--primary-foreground`, `--ring`, `--destructive`,
   `--destructive-foreground` di blok `:root` / `.dark` diganti ke token di atas.
2. `--primary-foreground` = `#ffffff` (teks di atas maroon).
3. Hapus blok `.dark` bila aplikasi belum mendukung mode gelap.
4. Jangan menambah token warna baru — pakai yang sudah ada di `@theme`.
5. Komponen hasil preset disesuaikan agar memakai kelas token LibScan
   (`bg-brand-700`, `text-ink`, `border-line`, `rounded-field`, dst.) dan target
   sentuh minimal 44 px seperti `components/ui/button.tsx`.

## 7. Kapan memasang

Pasang pustaka hanya saat ada kebutuhan nyata:

- **Zod** — saat aturan validasi mulai dipakai di lebih dari satu tempat.
- **React Hook Form** — saat form punya banyak field / validasi bergantung.
- **Axios** — saat ada pemanggilan API dari komponen client yang butuh interceptor
  atau penanganan error seragam.
- **useDebounce** — saat ada input pencarian atau filter yang memicu permintaan.

Sampai saat itu, pertahankan pola yang sudah berjalan: Server Action +
`useActionState` untuk form, `fetch`/service di `lib/queries` untuk data halaman.
