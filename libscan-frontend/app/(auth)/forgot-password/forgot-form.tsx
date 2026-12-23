"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import {
  requestPasswordResetAction,
  type AuthState,
} from "@/lib/actions/auth";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { describedBy, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    requestPasswordResetAction,
    {},
  );
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!state.sentAt) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [state.sentAt]);

  const elapsed = now > 0 && state.sentAt
    ? Math.floor((now - Date.parse(state.sentAt)) / 1000)
    : 0;
  const cooldown = state.sentAt ? Math.max(0, Math.min(60, 60 - elapsed)) : 0;

  return (
    <div className="rounded-card border border-line bg-paper p-6 sm:p-7">
      <h1 className="text-xl font-semibold text-ink">Lupa password</h1>
      <p className="mt-1 text-sm text-muted">
        Masukkan NIM atau email kampus. Kami akan mengirim tautan untuk mengatur
        ulang password.
      </p>

      {state.notice ? (
        <Alert tone="info" className="mt-4">
          {state.notice}
        </Alert>
      ) : null}

      {state.emailSent === false && !state.demoLink ? (
        <Alert tone="warning" className="mt-3" title="Email belum terkirim">
          <p>
            Kami gagal mengirim email. Coba kirim ulang beberapa saat lagi, atau
            hubungi petugas perpustakaan.
          </p>
        </Alert>
      ) : null}

      {state.demoLink ? (
        <Alert tone="info" className="mt-3" title="Mode demo">
          <Link href={state.demoLink} className="font-medium text-brand-700 underline">
            Buka tautan atur ulang password
          </Link>
        </Alert>
      ) : null}

      <form action={formAction} className="mt-5 space-y-4">
        <Field
          id="identifier"
          label="NIM atau email"
          error={state.fieldErrors?.identifier}
        >
          <Input
            id="identifier"
            name="identifier"
            autoComplete="username"
            placeholder="2412005 atau 2412005@students.universitasmulia.ac.id"
            aria-invalid={state.fieldErrors?.identifier ? true : undefined}
            aria-describedby={describedBy(
              "identifier",
              undefined,
              state.fieldErrors?.identifier,
            )}
            required
          />
        </Field>

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Mengirim..." : "Kirim link"}
        </Button>

        {state.notice ? (
          <Button
            type="submit"
            variant="secondary"
            className="w-full"
            disabled={cooldown > 0 || pending}
          >
            {cooldown > 0 ? `Kirim ulang dalam ${cooldown} detik` : "Kirim ulang"}
          </Button>
        ) : null}
      </form>

      <p className="mt-6 text-sm text-muted">
        <Link
          href="/login"
          className="font-medium text-brand-700 underline-offset-4 hover:underline"
        >
          Kembali ke login
        </Link>
      </p>
    </div>
  );
}
