import { appendFile } from "node:fs/promises";
import path from "node:path";

export type MailMessage = {
  to: string;
  subject: string;
  text: string;
};

export type MailResult = { sent: true } | { sent: false; reason: string };

function appUrl() {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}

function isDemoMode() {
  return process.env.DEMO_MODE === "true";
}

function smtpConfig() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  return {
    host,
    port: Number.isFinite(port) ? port : 587,
    user,
    pass,
    from: process.env.SMTP_FROM ?? user,
  };
}

/**
 * Kirim email nyata lewat SMTP bila SMTP_HOST/SMTP_USER/SMTP_PASS diatur dan
 * DEMO_MODE bukan "true". Bila tidak, email ditulis ke berkas lokal
 * (.mail-outbox.log) supaya alur demo tetap bisa ditelusuri tanpa server
 * kantor pos. Kegagalan kirim tidak pernah melempar: pemanggil menerima
 * { sent: false } (PRD-001 FR-20 / NFR-7).
 */
export async function sendMail(message: MailMessage): Promise<MailResult> {
  const config = smtpConfig();

  if (config && !isDemoMode()) {
    try {
      const { createTransport } = await import("nodemailer");
      const transport = createTransport({
        host: config.host,
        port: config.port,
        secure: config.port === 465,
        auth: { user: config.user, pass: config.pass },
      });
      await transport.sendMail({
        from: config.from,
        to: message.to,
        subject: message.subject,
        text: message.text,
      });
      return { sent: true };
    } catch (error) {
      return {
        sent: false,
        reason: error instanceof Error ? error.message : "SMTP gagal",
      };
    }
  }

  // Mode demo / SMTP belum dikonfigurasi: catat ke berkas agar isi dan tautan
  // tetap dapat diperiksa pengembang tanpa mengirim email sungguhan.
  try {
    const line = JSON.stringify({
      at: new Date().toISOString(),
      to: message.to,
      subject: message.subject,
      text: message.text,
      link: message.text.match(/https?:\/\/\S+/)?.[0] ?? null,
    });
    await appendFile(
      path.join(process.cwd(), ".mail-outbox.log"),
      `${line}\n`,
      "utf8",
    );
  } catch {
    // Diabaikan: kegagalan menulis log tidak boleh menggagalkan pendaftaran.
  }

  return { sent: false, reason: "DEMO_MODE" };
}

export function verifyEmailMessage({
  to,
  name,
  token,
  ttlHours,
}: {
  to: string;
  name: string;
  token: string;
  ttlHours: number;
}): MailMessage {
  const link = `${appUrl()}/verify?token=${encodeURIComponent(token)}`;
  return {
    to,
    subject: "Verifikasi akun LibScan",
    text: [
      `Halo ${name},`,
      "",
      "Terima kasih sudah mendaftar di LibScan, perpustakaan Universitas Mulia.",
      "Buka tautan berikut untuk mengaktifkan akunmu:",
      link,
      "",
      `Tautan ini berlaku ${ttlHours} jam dan hanya dapat dipakai satu kali.`,
      "Jika kamu tidak merasa mendaftar, abaikan email ini.",
      "",
      "Salam,",
      "Perpustakaan Universitas Mulia",
    ].join("\n"),
  };
}

export function resetPasswordMessage({
  to,
  name,
  token,
  ttlMinutes,
}: {
  to: string;
  name: string;
  token: string;
  ttlMinutes: number;
}): MailMessage {
  const link = `${appUrl()}/reset-password?token=${encodeURIComponent(token)}`;
  return {
    to,
    subject: "Atur ulang password LibScan",
    text: [
      `Halo ${name},`,
      "",
      "Kami menerima permintaan untuk mengatur ulang password akun LibScan kamu.",
      "Buka tautan berikut untuk membuat password baru:",
      link,
      "",
      `Tautan ini berlaku ${ttlMinutes} menit dan hanya dapat dipakai satu kali.`,
      "Setelah password diganti, semua sesi lama otomatis berakhir.",
      "Jika kamu tidak meminta ini, abaikan email ini dan password lama tetap berlaku.",
      "",
      "Salam,",
      "Perpustakaan Universitas Mulia",
    ].join("\n"),
  };
}

export function passwordChangedMessage({
  to,
  name,
}: {
  to: string;
  name: string;
}): MailMessage {
  return {
    to,
    subject: "Password LibScan sudah diganti",
    text: [
      `Halo ${name},`,
      "",
      "Password akun LibScan kamu baru saja diganti.",
      "Semua sesi lama di perangkat lain sudah otomatis berakhir.",
      "",
      "Jika bukan kamu yang melakukannya, segera hubungi petugas perpustakaan.",
      "",
      "Salam,",
      "Perpustakaan Universitas Mulia",
    ].join("\n"),
  };
}
