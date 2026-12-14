import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "./reset-form";
import { hashToken } from "@/lib/auth/tokens";
import { isPast } from "@/lib/time";
import { Alert } from "@/components/ui/alert";
import { buttonStyles } from "@/components/ui/button";
import { prisma } from "@/lib/db";

export const instant = false;

export const metadata: Metadata = {
  title: "Atur ulang password",
};

type ResetState = "invalid" | "expired" | "used" | "ready";

function InvalidCard({ title, body }: { title: string; body: string }) {
  return (
    <>
      <Alert tone="danger" className="mt-4" title={title}>
        {body}
      </Alert>
      <Link
        href="/forgot-password"
        className={`${buttonStyles("primary", "lg")} mt-5 w-full`}
      >
        Minta link baru
      </Link>
    </>
  );
}

export default async function ResetPasswordPage({
  searchParams,
}: PageProps<"/reset-password">) {
  const params = await searchParams;
  const raw = typeof params.token === "string" ? params.token : "";

  let state: ResetState = "invalid";

  if (raw) {
    const token = await prisma.verificationToken.findUnique({
      where: { tokenHash: hashToken(raw) },
      select: {
        usedAt: true,
        expiresAt: true,
        type: true,
        user: { select: { status: true } },
      },
    });

    if (!token || token.type !== "RESET_PASSWORD") {
      state = "invalid";
    } else if (token.usedAt) {
      state = "used";
    } else if (isPast(token.expiresAt)) {
      state = "expired";
    } else if (token.user.status !== "ACTIVE") {
      state = "invalid";
    } else {
      state = "ready";
    }
  }

  if (state === "ready") {
    return <ResetPasswordForm token={raw} />;
  }

  return (
    <div className="rounded-card border border-line bg-paper p-6 sm:p-7">
      <h1 className="text-xl font-semibold text-ink">Atur ulang password</h1>
      {state === "expired" ? (
        <InvalidCard
          title="Link sudah kedaluwarsa"
          body="Tautan atur ulang password berlaku 60 menit."
        />
      ) : null}
      {state === "used" ? (
        <InvalidCard
          title="Link sudah dipakai"
          body="Tautan ini sudah pernah dipakai untuk mengganti password."
        />
      ) : null}
      {state === "invalid" ? (
        <InvalidCard
          title="Link tidak valid"
          body="Tautan tidak dikenali. Minta tautan baru dari halaman lupa password."
        />
      ) : null}
    </div>
  );
}
