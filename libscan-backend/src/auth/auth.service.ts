import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { fail } from "../common/errors";
import { hashPassword, verifyPassword } from "./password";
import {
  RESEND_COOLDOWN_SECONDS,
  RESEND_LIMIT_PER_HOUR,
  RESET_TOKEN_TTL_MINUTES,
  VERIFICATION_TOKEN_TTL_HOURS,
  expiresInHours,
  expiresInMinutes,
  generateToken,
  hashToken,
} from "./tokens";
import { signSession } from "./jwt";
import {
  passwordChangedMessage,
  resetPasswordMessage,
  sendMail,
  verifyEmailMessage,
} from "../mailer";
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
} from "../validation";
import { DEMO_MODE } from "../config/constants";

/** Hash bcrypt valid untuk pembanding saat akun tidak ditemukan. */
const DUMMY_HASH =
  "$2b$10$CwTycUXWue0Thq9StjUM0uJ8DPLKXt1FYlwYpQW2G3c1ZgYlQ6vGa";

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  /** POST /auth/login */
  async login(identifierRaw: string, password: string) {
    const identifier = normalizeEmail(identifierRaw);

    if (!identifier) {
      fail("VALIDATION_FAILED", "NIM atau email wajib diisi", {
        identifier: "NIM atau email wajib diisi",
      });
    }
    if (!isNim(identifier) && !looksLikeEmail(identifier)) {
      fail(
        "VALIDATION_FAILED",
        "Masukkan NIM 7 digit atau email kampus",
        { identifier: "Masukkan NIM 7 digit atau email kampus" },
      );
    }
    if (!password) {
      fail("VALIDATION_FAILED", "Password wajib diisi", {
        password: "Password wajib diisi",
      });
    }

    const user = await this.prisma.user.findFirst({
      where: isNim(identifier) ? { nim: identifier } : { email: identifier },
      select: { id: true, password: true, role: true, status: true, name: true, email: true },
    });

    // Hash dummy: saat akun tidak ada, bcrypt tetap dijalankan supaya waktu
    // respons tidak membedakan "email salah" dari "password salah" (PRD-002 FR-3).
    const hash = user?.password ?? DUMMY_HASH;
    const passwordOk = await verifyPassword(password, hash);

    if (!user || !passwordOk) {
      fail("INVALID_CREDENTIALS", "NIM/email atau password salah");
    }

    if (user.status === "PENDING") {
      fail(
        "ACCOUNT_NOT_VERIFIED",
        "Akun belum diverifikasi. Buka link verifikasi di email kampusmu.",
      );
    }
    if (user.status === "INACTIVE") {
      fail("ACCOUNT_INACTIVE", "Akun dinonaktifkan, hubungi petugas perpustakaan");
    }

    const accessToken = await signSession(user.id);
    return {
      accessToken,
      expiresIn: Number(process.env.JWT_EXPIRES_IN_HOURS ?? 8) * 3600,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
  }

  /** GET /auth/me */
  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, role: true },
    });
    if (!user) fail("UNAUTHORIZED", "Sesi tidak valid");
    return user;
  }

  /** POST /auth/register */
  async register(input: {
    nim: string;
    email: string;
    name: string;
    password: string;
    confirmation: string;
  }) {
    const nim = normalizeInput(input.nim);
    const email = normalizeEmail(input.email);
    const name = normalizeInput(input.name);
    const password = input.password;
    const confirmation = input.confirmation;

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
      fail("VALIDATION_FAILED", "Data yang dikirim tidak valid", fieldErrors);
    }

    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ nim }, { email }] },
      select: { id: true, status: true },
    });

    if (existing?.status === "ACTIVE") {
      fail("ALREADY_EXISTS", "NIM sudah terdaftar, silakan masuk", {
        nim: "NIM sudah terdaftar, silakan masuk",
      });
    }
    if (existing?.status === "INACTIVE") {
      fail(
        "ALREADY_EXISTS",
        "Akun dinonaktifkan, hubungi petugas perpustakaan",
        { nim: "Akun dinonaktifkan, hubungi petugas perpustakaan" },
      );
    }

    const passwordHash = await hashPassword(password);
    const user = existing
      ? await this.prisma.user.update({
          where: { id: existing.id },
          data: { name, password: passwordHash, email },
        })
      : await this.prisma.user.create({
          data: {
            nim,
            email,
            name,
            password: passwordHash,
            role: "MEMBER",
            status: "PENDING",
          },
        });

    const raw = await this.issueToken(
      user.id,
      "VERIFY_EMAIL",
      expiresInHours(VERIFICATION_TOKEN_TTL_HOURS),
    );

    const mail = await sendMail(
      verifyEmailMessage({
        to: email,
        name,
        token: raw,
        ttlHours: VERIFICATION_TOKEN_TTL_HOURS,
      }),
    );

    return {
      notice: "Pendaftaran berhasil. Cek email kampusmu untuk verifikasi.",
      pendingEmail: email,
      emailSent: mail.sent,
      ...(DEMO_MODE
        ? { demoEmail: email, demoLink: `/verify?token=${raw}` }
        : {}),
    };
  }

  /** POST /auth/resend-verification */
  async resendVerification(identifierRaw: string) {
    const identifier = normalizeEmail(identifierRaw);
    if (!identifier) {
      fail("VALIDATION_FAILED", "Email atau NIM wajib diisi", {
        identifier: "Email atau NIM wajib diisi",
      });
    }

    const user = await this.prisma.user.findFirst({
      where: isNim(identifier) ? { nim: identifier } : { email: identifier },
      select: { id: true, email: true, name: true, status: true },
    });

    const neutral = {
      notice: "Jika email terdaftar dan belum diverifikasi, link baru telah dikirim.",
    };

    if (!user || user.status !== "PENDING") return neutral;

    const latest = await this.prisma.verificationToken.findFirst({
      where: { userId: user.id, type: "VERIFY_EMAIL" },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });

    if (latest && Date.now() - latest.createdAt.getTime() < RESEND_COOLDOWN_SECONDS * 1000) {
      fail("RATE_LIMITED", "Coba lagi beberapa saat");
    }

    const lastHour = await this.prisma.verificationToken.count({
      where: {
        userId: user.id,
        type: "VERIFY_EMAIL",
        createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) },
      },
    });
    if (lastHour >= RESEND_LIMIT_PER_HOUR) {
      fail("RATE_LIMITED", "Coba lagi beberapa saat");
    }

    const raw = await this.issueToken(
      user.id,
      "VERIFY_EMAIL",
      expiresInHours(VERIFICATION_TOKEN_TTL_HOURS),
    );
    const mail = await sendMail(
      verifyEmailMessage({
        to: user.email,
        name: user.name,
        token: raw,
        ttlHours: VERIFICATION_TOKEN_TTL_HOURS,
      }),
    );

    return {
      ...neutral,
      emailSent: mail.sent,
      ...(DEMO_MODE
        ? { demoEmail: user.email, demoLink: `/verify?token=${raw}` }
        : {}),
    };
  }

  /** POST /auth/verify-email */
  async verifyEmail(raw: string) {
    if (!raw) fail("VALIDATION_FAILED", "Token wajib diisi", { token: "Token wajib diisi" });

    const token = await this.prisma.verificationToken.findUnique({
      where: { tokenHash: hashToken(raw) },
      select: {
        id: true,
        usedAt: true,
        expiresAt: true,
        userId: true,
        type: true,
      },
    });

    if (!token || token.type !== "VERIFY_EMAIL") {
      fail("TOKEN_INVALID", "Link tidak valid");
    }
    if (token.usedAt) fail("TOKEN_USED", "Link sudah dipakai");
    if (token.expiresAt.getTime() < Date.now()) {
      fail("TOKEN_EXPIRED", "Link sudah kedaluwarsa");
    }

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: token.userId },
        data: { status: "ACTIVE", emailVerifiedAt: new Date() },
      }),
      this.prisma.verificationToken.update({
        where: { id: token.id },
        data: { usedAt: new Date() },
      }),
    ]);

    return { status: "ACTIVE" };
  }

  /** POST /auth/forgot-password */
  async requestPasswordReset(identifierRaw: string) {
    const identifier = normalizeEmail(identifierRaw);

    const neutral = {
      notice:
        "Jika akun terdaftar, link untuk mengatur ulang password telah dikirim ke email akun.",
      sentAt: new Date().toISOString(),
    };

    if (!identifier) {
      fail("VALIDATION_FAILED", "NIM atau email wajib diisi", {
        identifier: "NIM atau email wajib diisi",
      });
    }
    if (!isNim(identifier) && !looksLikeEmail(identifier)) {
      fail("VALIDATION_FAILED", "Masukkan NIM 7 digit atau email kampus", {
        identifier: "Masukkan NIM 7 digit atau email kampus",
      });
    }

    const user = await this.prisma.user.findFirst({
      where: isNim(identifier) ? { nim: identifier } : { email: identifier },
      select: { id: true, email: true, name: true, status: true },
    });

    if (!user || user.status === "INACTIVE") return neutral;

    const type = user.status === "PENDING" ? "VERIFY_EMAIL" : "RESET_PASSWORD";
    const latest = await this.prisma.verificationToken.findFirst({
      where: { userId: user.id, type },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });
    if (latest && Date.now() - latest.createdAt.getTime() < RESEND_COOLDOWN_SECONDS * 1000) {
      return neutral;
    }

    const lastHour = await this.prisma.verificationToken.count({
      where: {
        userId: user.id,
        type,
        createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) },
      },
    });
    if (lastHour >= RESEND_LIMIT_PER_HOUR) return neutral;

    const raw = await this.issueToken(
      user.id,
      type,
      expiresInMinutes(
        type === "RESET_PASSWORD" ? RESET_TOKEN_TTL_MINUTES : 60 * 24,
      ),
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
            ttlHours: VERIFICATION_TOKEN_TTL_HOURS,
          }),
    );

    return {
      ...neutral,
      emailSent: mail.sent,
      ...(DEMO_MODE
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

  /** POST /auth/validate-verify-token — status token verifikasi untuk halaman /verify. */
  async validateVerifyToken(raw: string) {
    if (!raw) return { state: "missing" as const };

    const token = await this.prisma.verificationToken.findUnique({
      where: { tokenHash: hashToken(raw) },
      select: {
        usedAt: true,
        expiresAt: true,
        type: true,
        user: { select: { status: true } },
      },
    });

    if (!token || token.type !== "VERIFY_EMAIL") {
      return { state: "invalid" as const };
    }
    if (token.user.status === "ACTIVE") return { state: "active" as const };
    if (token.usedAt) return { state: "used" as const };
    if (token.expiresAt.getTime() < Date.now()) {
      return { state: "expired" as const };
    }
    return { state: "ready" as const };
  }

  /** POST /auth/validate-reset-token */
  async validateResetToken(raw: string) {
    const token = await this.prisma.verificationToken.findUnique({
      where: { tokenHash: hashToken(raw) },
      select: { id: true, usedAt: true, expiresAt: true, type: true },
    });
    if (!token || token.type !== "RESET_PASSWORD") {
      return { valid: false, reason: "invalid" as const };
    }
    if (token.usedAt) return { valid: false, reason: "used" as const };
    if (token.expiresAt.getTime() < Date.now()) {
      return { valid: false, reason: "expired" as const };
    }
    return { valid: true };
  }

  /** POST /auth/reset-password */
  async resetPassword(input: {
    token: string;
    password: string;
    confirmation: string;
  }) {
    const fieldErrors: Record<string, string> = {};
    const passwordError = validatePassword(input.password);
    if (passwordError) fieldErrors.password = passwordError;
    const confirmationError = validateConfirmation(
      input.password,
      input.confirmation,
    );
    if (confirmationError) fieldErrors.confirmation = confirmationError;
    if (Object.keys(fieldErrors).length > 0) {
      fail("VALIDATION_FAILED", "Data yang dikirim tidak valid", fieldErrors);
    }

    const token = await this.prisma.verificationToken.findUnique({
      where: { tokenHash: hashToken(input.token) },
      select: {
        id: true,
        usedAt: true,
        expiresAt: true,
        userId: true,
        type: true,
        user: {
          select: { id: true, email: true, name: true, password: true, status: true },
        },
      },
    });

    if (!token || token.type !== "RESET_PASSWORD") {
      fail("TOKEN_INVALID", "Link tidak valid");
    }
    if (token.usedAt) fail("TOKEN_USED", "Link sudah dipakai");
    if (token.expiresAt.getTime() < Date.now()) {
      fail("TOKEN_EXPIRED", "Link sudah kedaluwarsa");
    }
    if (token.user.status !== "ACTIVE") {
      fail("TOKEN_INVALID", "Link tidak valid");
    }

    if (await verifyPassword(input.password, token.user.password)) {
      fail(
        "VALIDATION_FAILED",
        "Password baru harus berbeda dari yang lama",
        { password: "Password baru harus berbeda dari yang lama" },
      );
    }

    const passwordHash = await hashPassword(input.password);
    const changedAt = new Date();

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: token.user.id },
        data: { password: passwordHash, passwordChangedAt: changedAt },
      }),
      this.prisma.verificationToken.update({
        where: { id: token.id },
        data: { usedAt: changedAt },
      }),
      // PRD-017: cabut semua token reset lain milik akun ini.
      this.prisma.verificationToken.updateMany({
        where: {
          userId: token.user.id,
          type: "RESET_PASSWORD",
          usedAt: null,
          id: { not: token.id },
        },
        data: { usedAt: changedAt },
      }),
    ]);

    await sendMail(
      passwordChangedMessage({ to: token.user.email, name: token.user.name }),
    );

    return { status: "ok" };
  }

  /** POST /auth/demo-login */
  async demoLogin(emailRaw: string) {
    if (!DEMO_MODE) {
      fail("NOT_FOUND", "Halaman tidak ditemukan");
    }
    const email = normalizeEmail(emailRaw);
    const user = await this.prisma.user.findFirst({
      where: { email, status: "ACTIVE" },
      select: { id: true, role: true },
    });
    if (!user) {
      fail("INVALID_CREDENTIALS", "Akun demo tidak ditemukan");
    }

    const accessToken = await signSession(user.id);
    return { accessToken, user: { id: user.id, role: user.role } };
  }

  private async issueToken(
    userId: string,
    type: "VERIFY_EMAIL" | "RESET_PASSWORD",
    expiresAt: Date,
  ) {
    const raw = generateToken();
    await this.prisma.verificationToken.updateMany({
      where: { userId, type, usedAt: null },
      data: { usedAt: new Date() },
    });
    await this.prisma.verificationToken.create({
      data: { userId, type, tokenHash: hashToken(raw), expiresAt },
    });
    return raw;
  }
}
