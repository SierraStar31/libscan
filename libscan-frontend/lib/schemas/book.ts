import { z } from "zod";

export const bookSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Judul wajib diisi")
    .max(200, "Judul maksimal 200 karakter"),
  author: z
    .string()
    .trim()
    .min(1, "Penulis wajib diisi")
    .max(150, "Penulis maksimal 150 karakter"),
  category: z
    .string()
    .trim()
    .min(1, "Kategori wajib diisi")
    .max(60, "Kategori maksimal 60 karakter"),
  price: z
    .string()
    .trim()
    .min(1, "Harga wajib diisi")
    .refine((value) => Number.isInteger(Number(value)), "Harga harus berupa angka")
    .refine(
      (value) => Number(value) >= 1_000 && Number(value) <= 50_000_000,
      "Harga antara Rp1.000 dan Rp50.000.000",
    ),
  isbn: z
    .string()
    .trim()
    .transform((value) => value.replace(/[-\s]/g, ""))
    .refine(
      (value) => value === "" || /^\d{10}$|^\d{13}$/.test(value),
      "ISBN harus 10 atau 13 digit angka",
    ),
});

export const addCopiesSchema = z.object({
  count: z
    .string()
    .trim()
    .min(1, "Jumlah eksemplar wajib diisi")
    .refine((value) => Number.isInteger(Number(value)), "Jumlah eksemplar harus berupa angka")
    .refine(
      (value) => Number(value) >= 1 && Number(value) <= 50,
      "Jumlah eksemplar harus antara 1 dan 50",
    ),
});

export type BookValues = z.infer<typeof bookSchema>;
export type AddCopiesValues = z.infer<typeof addCopiesSchema>;
