import { z } from "zod";

export const EMAIL_DOMAIN =
  process.env.NEXT_PUBLIC_EMAIL_DOMAIN ??
  process.env.ALLOWED_EMAIL_DOMAIN ??
  "students.universitasmulia.ac.id";

/** Aturan yang sama dengan backend (libscan-backend/src/validation.ts). */
export const nimSchema = z
  .string()
  .trim()
  .min(1, "NIM wajib diisi")
  .regex(/^\d+$/, "NIM harus berupa angka")
  .length(7, "NIM harus 7 digit angka");

export const nameSchema = z
  .string()
  .trim()
  .min(1, "Nama lengkap wajib diisi")
  .min(3, "Nama minimal 3 karakter")
  .max(100, "Nama maksimal 100 karakter")
  .regex(
    /^[A-Za-z.'\-\s]+$/,
    "Nama hanya boleh berisi huruf, spasi, titik, apostrof, dan tanda hubung",
  );

export const passwordSchema = z
  .string()
  .min(1, "Password wajib diisi")
  .min(8, "Password minimal 8 karakter")
  .max(64, "Password maksimal 64 karakter")
  .regex(/[A-Za-z]/, "Password harus memuat huruf")
  .regex(/\d/, "Password harus memuat angka");

export const identifierSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "NIM atau email wajib diisi")
  .refine(
    (value) => /^\d{7}$/.test(value) || value.includes("@"),
    "Masukkan NIM 7 digit atau email kampus",
  );

export function campusEmailSchema(nim: string) {
  const expected = `${nim}@${EMAIL_DOMAIN}`.toLowerCase();
  return z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Email kampus wajib diisi")
    .refine((value) => value.includes("@"), "Format email tidak valid")
    .refine(
      (value) => value === expected,
      `Email harus sama dengan NIM, contoh: ${expected}`,
    );
}

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Email wajib diisi")
  .refine((value) => value.includes("@"), "Format email tidak valid");
