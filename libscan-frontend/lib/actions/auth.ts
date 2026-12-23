"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  clearSessionCookie,
  setSessionCookie,
  signSession,
} from "@/lib/auth/session";
import {
  RESEND_COOLDOWN_SECONDS,
  RESEND_LIMIT_PER_HOUR,
  RESET_TOKEN_TTL_MINUTES,
  VERIFY_TOKEN_TTL_HOURS,
  expiresInHours,
  expiresInMinutes,
  generateToken,
  hashToken,
} from "@/lib/auth/tokens";
import { homeForRole, type SessionRole } from "@/lib/auth/guard";
import {
  passwordChangedMessage,
  resetPasswordMessage,
  sendMail,
  verifyEmailMessage,
} from "@/lib/mailer";
import {
  isNim,
  looksLikeEmail,
  normalizeEmail,
  normalizeInput,
  validateCampusEmail,
  validateConfirmation,
  validateName,
  validateNim,
  validatePassword,
} from "@/lib/validation";

export type AuthState = {
  error?: string;
  notice?: string;
  fieldErrors?: Record<string, string>;
  pendingEmail?: string;
  demoLink?: string;
  demoEmail?: string;
  sentAt?: string;
  /** false bila email gagal terkirim (PRD-001 FR-20); halaman menampilkan tombol kirim ulang. */
  emailSent?: boolean;
};

function safeNext(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

async function issueToken(
  userId: string,
  type: "VERIFY_EMAIL" | "RESET_PASSWORD",
  expiresAt: Date,
) {
  const raw = generateToken();
  await prisma.verificationToken.updateMany({
    where: { userId, type, usedAt: null },
    data: { usedAt: new Date() },
  });
  await prisma.verificationToken.create({
    data: { userId, type, tokenHash: hashToken(raw), expiresAt },
  });
  return raw;
}

export async function loginAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const identifier = normalizeEmail(String(formData.get("identifier") ?? ""));
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));

  if (!identifier) {
    return { fieldErrors: { identifier: "NIM atau email wajib diisi" } };
  }
  if (!isNim(identifier) && !looksLikeEmail(identifier)) {
    return {
      fieldErrors: { identifier: "Masukkan NIM 7 digit atau email kampus" },
    };
  }
  if (!password) {
    return { fieldErrors: { password: "Password wajib diisi" } };
  }

  const user = await prisma.user.findFirst({
    where: isNim(identifier)
      ? { nim: identifier }
      : { email: identifier },
    select: { id: true, password: true, role: true, status: true },
  });

  if (!user || !(await verifyPassword(password, user.password))) {
    return { error: "NIM/email atau password salah" };
  }

  if (user.status === "PENDING") {
    return {
      error: "Akun belum diverifikasi. Buka link verifikasi di email kampusmu.",
      pendingEmail: identifier,
    };
  }

  if (user.status === "INACTIVE") {
    return { error: "Akun dinonaktifkan, hubungi petugas perpustakaan" };
  }

  const token = await signSession(user.id);
  await setSessionCookie(token);
  redirect(next ?? homeForRole(user.role as SessionRole));
}

export async function logoutAction() {
  await clearSessionCookie();
  redirect("/login");
}

export async function registerAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const nim = normalizeInput(String(formData.get("nim") ?? ""));
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const name = normalizeInput(String(formData.get("name") ?? ""));
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");

  const fieldErrors: Record<string, string> = {};
  const nimError = validateNim(nim);
  if (nimError) fieldErrors.nim = nimError;
  if (!nimError) {
    const emailError = validateCampusEmail(nim, email);
    if (emailError) fieldErrors.email = emailError;
  }
  const nameError = validateName(name);
  if (nameError) fieldErrors.name = nameError;
  const passwordError = validatePassword(password);
  if (passwordError) fieldErrors.password = passwordError;
  const confirmationError = validateConfirmation(password, confirmation);
  if (confirmationError) fieldErrors.confirmation = confirmationError;

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  const existing = await prisma.user.findFirst({
    where: { OR: [{ nim }, { email }] },
    select: { id: true, status: true },
  });

  if (existing?.status === "ACTIVE") {
    return { fieldErrors: { nim: "NIM sudah terdaftar, silakan masuk" } };
  }
  if (existing?.status === "INACTIVE") {
    return {
      fieldErrors: {
        nim: "Akun dinonaktifkan, hubungi petugas perpustakaan",
      },
    };
  }

  const passwordHash = await hashPassword(password);
  const user = existing
    ? await prisma.user.update({
        where: { id: existing.id },
        data: { name, password: passwordHash, email },
      })
    : await prisma.user.create({
        data: {
          nim,
          email,
          name,
          password: passwordHash,
          role: "MEMBER",
          status: "PENDING",
        },
      });

  const raw = await issueToken(
    user.id,
    "VERIFY_EMAIL",
    expiresInHours(VERIFY_TOKEN_TTL_HOURS),
  );

  const mail = await sendMail(
    verifyEmailMessage({
      to: email,
      name,
      token: raw,
      ttlHours: VERIFY_TOKEN_TTL_HOURS,
    }),
  );

  const demoMode = process.env.DEMO_MODE === "true";

  return {
    notice:
      "Pendaftaran berhasil. Cek email kampusmu untuk verifikasi.",
    pendingEmail: email,
    emailSent: mail.sent,
    ...(demoMode
      ? { demoEmail: email, demoLink: `/verify?token=${raw}` }
      : {}),
  };
}

export async function resendVerificationAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const identifier = normalizeEmail(String(formData.get("identifier") ?? ""));
  if (!identifier) {
    return { fieldErrors: { identifier: "Email atau NIM wajib diisi" } };
  }

  const user = await prisma.user.findFirst({
    where: isNim(identifier) ? { nim: identifier } : { email: identifier },
    select: { id: true, email: true, name: true, status: true },
  });

  const neutral: AuthState = {
    notice:
      "Jika email terdaftar dan belum diverifikasi, link baru telah dikirim.",
  };

  if (!user || user.status !== "PENDING") return neutral;

  const latest = await prisma.verificationToken.findFirst({
    where: { userId: user.id, type: "VERIFY_EMAIL" },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });

  if (
    latest &&
    Date.now() - latest.createdAt.getTime() < RESEND_COOLDOWN_SECONDS * 1000
  ) {
    return { error: "Coba lagi beberapa saat" };
  }

  const lastHour = await prisma.verificationToken.count({
    where: {
      userId: user.id,
      type: "VERIFY_EMAIL",
      createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) },
    },
  });

  if (lastHour >= RESEND_LIMIT_PER_HOUR) {
    return { error: "Coba lagi beberapa saat" };
  }

  const raw = await issueToken(
    user.id,
    "VERIFY_EMAIL",
    expiresInHours(VERIFY_TOKEN_TTL_HOURS),
  );

  const mail = await sendMail(
    verifyEmailMessage({
      to: user.email,
      name: user.name,
      token: raw,
      ttlHours: VERIFY_TOKEN_TTL_HOURS,
    }),
  );

  const demoMode = process.env.DEMO_MODE === "true";

  return {
    ...neutral,
    emailSent: mail.sent,
    ...(demoMode
      ? { demoEmail: user.email, demoLink: `/verify?token=${raw}` }
      : {}),
  };
}

export async function verifyEmailAction(formData: FormData) {
  const raw = String(formData.get("token") ?? "");
  if (!raw) {
    redirect("/verify?state=missing");
  }

  const token = await prisma.verificationToken.findUnique({
    where: { tokenHash: hashToken(raw) },
    select: {
      id: true,
      usedAt: true,
      expiresAt: true,
      userId: true,
      type: true,
      user: { select: { status: true } },
    },
  });

  if (!token || token.type !== "VERIFY_EMAIL") {
    redirect("/verify?state=invalid");
  }
  if (token.usedAt) {
    redirect("/verify?state=used");
  }
  if (token.expiresAt.getTime() < Date.now()) {
    redirect("/verify?state=expired");
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: token.userId },
      data: { status: "ACTIVE", emailVerifiedAt: new Date() },
    }),
    prisma.verificationToken.update({
      where: { id: token.id },
      data: { usedAt: new Date() },
    }),
  ]);

  redirect("/login?verified=1");
}

export async function requestPasswordResetAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const identifier = normalizeEmail(String(formData.get("identifier") ?? ""));

  const neutral: AuthState = {
    notice:
      "Jika akun terdaftar, link untuk mengatur ulang password telah dikirim ke email akun.",
    sentAt: new Date().toISOString(),
  };

  if (!identifier) {
    return { fieldErrors: { identifier: "NIM atau email wajib diisi" } };
  }
  if (!isNim(identifier) && !looksLikeEmail(identifier)) {
    return {
      fieldErrors: { identifier: "Masukkan NIM 7 digit atau email kampus" },
    };
  }

  const user = await prisma.user.findFirst({
    where: isNim(identifier) ? { nim: identifier } : { email: identifier },
    select: { id: true, email: true, name: true, status: true },
  });

  if (!user || user.status === "INACTIVE") return neutral;

  const type = user.status === "PENDING" ? "VERIFY_EMAIL" : "RESET_PASSWORD";
  const latest = await prisma.verificationToken.findFirst({
    where: { userId: user.id, type },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });

  if (
    latest &&
    Date.now() - latest.createdAt.getTime() < RESEND_COOLDOWN_SECONDS * 1000
  ) {
    return neutral;
  }

  const lastHour = await prisma.verificationToken.count({
    where: {
      userId: user.id,
      type,
      createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) },
    },
  });
  if (lastHour >= RESEND_LIMIT_PER_HOUR) return neutral;

  const raw = await issueToken(
    user.id,
    type,
    expiresInMinutes(type === "RESET_PASSWORD" ? RESET_TOKEN_TTL_MINUTES : 60 * 24),
  );

  const mail = await sendMail(
    type === "RESET_PASSWORD"
      ? resetPasswordMessage({
          to: user.email,
          name: user.name,
          token: raw,
          ttlMinutes: RESET_TOKEN_TTL_MINUTES,
        })
      : verifyEmailMessage({
          to: user.email,
          name: user.name,
          token: raw,
          ttlHours: VERIFY_TOKEN_TTL_HOURS,
        }),
  );

  const demoMode = process.env.DEMO_MODE === "true";

  return {
    ...neutral,
    emailSent: mail.sent,
    ...(demoMode
      ? {
          demoEmail: user.email,
          demoLink:
            type === "RESET_PASSWORD"
              ? `/reset-password?token=${raw}`
              : `/verify?token=${raw}`,
        }
      : {}),
  };
}

export async function resetPasswordAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const raw = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");

  const fieldErrors: Record<string, string> = {};
  const passwordError = validatePassword(password);
  if (passwordError) fieldErrors.password = passwordError;
  const confirmationError = validateConfirmation(password, confirmation);
  if (confirmationError) fieldErrors.confirmation = confirmationError;
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const token = await prisma.verificationToken.findUnique({
    where: { tokenHash: hashToken(raw) },
    select: {
      id: true,
      usedAt: true,
      expiresAt: true,
      userId: true,
      type: true,
      user: { select: { id: true, email: true, name: true, password: true, status: true } },
    },
  });

  if (!token || token.type !== "RESET_PASSWORD") {
    return { error: "Link tidak valid" };
  }
  if (token.usedAt) return { error: "Link sudah dipakai" };
  if (token.expiresAt.getTime() < Date.now()) {
    return { error: "Link sudah kedaluwarsa" };
  }
  if (token.user.status !== "ACTIVE") return { error: "Link tidak valid" };

  if (await verifyPassword(password, token.user.password)) {
    return { fieldErrors: { password: "Password baru harus berbeda dari yang lama" } };
  }

  const passwordHash = await hashPassword(password);
  const changedAt = new Date();

  await prisma.$transaction([
    prisma.user.update({
      where: { id: token.user.id },
      data: { password: passwordHash, passwordChangedAt: changedAt },
    }),
    prisma.verificationToken.update({
      where: { id: token.id },
      data: { usedAt: changedAt },
    }),
    // PRD-017: cabut semua token reset lain milik akun ini.
    prisma.verificationToken.updateMany({
      where: {
        userId: token.user.id,
        type: "RESET_PASSWORD",
        usedAt: null,
        id: { not: token.id },
      },
      data: { usedAt: changedAt },
    }),
  ]);

  // Pemberitahuan perubahan password (PRD-017). Kegagalan kirim diabaikan.
  await sendMail(
    passwordChangedMessage({ to: token.user.email, name: token.user.name }),
  );

  redirect("/login?reset=1");
}

export async function demoLoginAction(formData: FormData) {
  if (process.env.DEMO_MODE !== "true") {
    redirect("/login");
  }

  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const user = await prisma.user.findFirst({
    where: { email, status: "ACTIVE" },
    select: { id: true, role: true },
  });

  if (!user) {
    redirect("/login?demo=missing");
  }

  const token = await signSession(user.id);
  await setSessionCookie(token);
  redirect(homeForRole(user.role as SessionRole));
}
