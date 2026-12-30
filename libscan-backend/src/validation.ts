import { ALLOWED_EMAIL_DOMAIN } from "./config/constants";

export const EMAIL_DOMAIN = ALLOWED_EMAIL_DOMAIN;

export function normalizeInput(value: string) {
  return value.trim();
}

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export function isNim(value: string) {
  return /^\d{7}$/.test(value);
}

export function looksLikeEmail(value: string) {
  return value.includes("@");
}

export function validateNim(value: string): string | null {
  if (!value) return "NIM wajib diisi";
  if (!/^\d+$/.test(value)) return "NIM harus berupa angka";
  if (value.length !== 7) return "NIM harus 7 digit angka";
  return null;
}

export function validateCampusEmail(nim: string, email: string): string | null {
  if (!email) return "Email kampus wajib diisi";
  const expected = `${nim}@${EMAIL_DOMAIN}`.toLowerCase();
  if (!email.includes("@")) return "Format email tidak valid";
  if (email !== expected) {
    return `Email harus sama dengan NIM, contoh: ${nim}@${EMAIL_DOMAIN}`;
  }
  return null;
}

export function validateName(value: string): string | null {
  if (!value) return "Nama lengkap wajib diisi";
  if (value.length < 3) return "Nama minimal 3 karakter";
  if (value.length > 100) return "Nama maksimal 100 karakter";
  if (!/^[A-Za-z.'\-\s]+$/.test(value)) {
    return "Nama hanya boleh berisi huruf, spasi, titik, apostrof, dan tanda hubung";
  }
  return null;
}

export function validatePassword(value: string): string | null {
  if (!value) return "Password wajib diisi";
  if (value.length < 8) return "Password minimal 8 karakter";
  if (value.length > 64) return "Password maksimal 64 karakter";
  if (!/[A-Za-z]/.test(value)) return "Password harus memuat huruf";
  if (!/\d/.test(value)) return "Password harus memuat angka";
  return null;
}

export function validateConfirmation(password: string, confirmation: string) {
  if (!confirmation) return "Konfirmasi password wajib diisi";
  if (password !== confirmation) return "Konfirmasi password tidak sama";
  return null;
}
