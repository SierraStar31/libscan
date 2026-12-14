import type { Metadata } from "next";
import Link from "next/link";
import { ResendVerificationForm } from "./resend-form";
import { verifyEmailAction } from "@/lib/actions/auth";
import { hashToken } from "@/lib/auth/tokens";
import { isPast } from "@/lib/time";
import { Alert } from "@/components/ui/alert";
import { Button, buttonStyles } from "@/components/ui/button";
import { prisma } from "@/lib/db";

export const instant = false;

export const metadata: Metadata = {
  title: "Verifikasi akun",
};

type VerifyState =
  | "missing"
  | "invalid"
  | "used"
  | "expired"
  | "active"
  | "ready";

const forcedStates: VerifyState[] = ["missing", "invalid", "used", "expired"];

export default async function VerifyPage({ searchParams }: PageProps<"/verify">) {
  const params = await searchParams;
  const raw = typeof params.token === "string" ? params.token : "";
  const forced = typeof params.state === "string" ? params.state : null;

  let state: VerifyState = "missing";

  if (forced && forcedStates.includes(forced as VerifyState)) {
    state = forced as VerifyState;
  } else if (raw) {
    const token = await prisma.verificationToken.findUnique({
      where: { tokenHash: hashToken(raw) },
      select: {
        usedAt: true,
        expiresAt: true,
        type: true,
        user: { select: { status: true } },
      },
    });

    if (!token || token.type !== "VERIFY_EMAIL") {
      state = "invalid";
    } else if (token.user.status === "ACTIVE") {
      state = "active";
    } else if (token.usedAt) {
      state = "used";
    } else if (isPast(token.expiresAt)) {
      state = "expired";
    } else {
      state = "ready";
    }
  }

  return (
    <div className="rounded-card border border-line bg-paper p-6 sm:p-7">
      <h1 className="text-xl font-semibold text-ink">Verifikasi akun</h1>

      {state === "ready" ? (
        <>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Tekan tombol di bawah untuk mengaktifkan akunmu. Tautan hanya dipakai
            sekali.
          </p>
          <form action={verifyEmailAction} className="mt-5">
            <input type="hidden" name="token" value={raw} />
            <Button type="submit" size="lg" className="w-full">
              Verifikasi akun sekarang
            </Button>
          </form>
        </>
      ) : null}

      {state === "active" ? (
        <>
          <Alert tone="success" className="mt-4">
            Akunmu sudah aktif.
          </Alert>
          <Link href="/login" className={`${buttonStyles("primary", "lg")} mt-5 w-full`}>
            Masuk
          </Link>
        </>
      ) : null}

      {state === "expired" ? (
        <>
          <Alert tone="warning" className="mt-4" title="Link sudah kedaluwarsa">
            Link verifikasi berlaku 24 jam. Minta link baru dengan email kampusmu.
          </Alert>
          <ResendVerificationForm />
        </>
      ) : null}

      {state === "used" ? (
        <>
          <Alert tone="warning" className="mt-4" title="Link sudah dipakai">
            Link ini sudah pernah dipakai. Minta link baru bila akun belum aktif.
          </Alert>
          <ResendVerificationForm />
        </>
      ) : null}

      {state === "invalid" ? (
        <>
          <Alert tone="danger" className="mt-4" title="Link tidak valid">
            Periksa kembali tautan dari email, atau daftar ulang bila perlu.
          </Alert>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/register" className={buttonStyles("secondary", "md")}>
              Halaman daftar
            </Link>
            <Link href="/login" className={buttonStyles("ghost", "md")}>
              Masuk
            </Link>
          </div>
        </>
      ) : null}

      {state === "missing" ? (
        <>
          <Alert tone="danger" className="mt-4" title="Link tidak lengkap">
            Tautan tidak memuat token verifikasi. Buka tautan langsung dari email
            kampusmu.
          </Alert>
          <ResendVerificationForm />
        </>
      ) : null}
    </div>
  );
}
