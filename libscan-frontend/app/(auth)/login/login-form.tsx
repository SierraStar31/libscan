"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import {
  demoLoginAction,
  loginAction,
  resendVerificationAction,
  type AuthState,
} from "@/lib/actions/auth";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { describedBy, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

type DemoAccount = { label: string; email: string; hint: string };

export function LoginForm({
  next,
  verified,
  reset,
  demoMode,
  demoAccounts,
  sessionExpired,
}: {
  next?: string;
  verified: boolean;
  reset: boolean;
  demoMode: boolean;
  demoAccounts: DemoAccount[];
  sessionExpired: boolean;
}) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    loginAction,
    {},
  );
  const [resendState, resendAction, resendPending] = useActionState<
    AuthState,
    FormData
  >(resendVerificationAction, {});
  const identifierRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.fieldErrors?.identifier) {
      identifierRef.current?.focus();
    } else if (state.fieldErrors?.password) {
      passwordRef.current?.focus();
    }
  }, [state.fieldErrors]);

  return (
    <div className="rounded-card border border-line bg-paper p-6 sm:p-7">
      <h1 className="text-xl font-semibold text-ink">Masuk ke LibScan</h1>
      <p className="mt-1 text-sm text-muted">
        Gunakan NIM atau email kampus beserta password akunmu.
      </p>

      <div className="mt-5 space-y-3">
        {sessionExpired ? (
          <Alert tone="info">Sesi berakhir, silakan masuk lagi.</Alert>
        ) : null}
        {verified ? (
          <Alert tone="success">Akun sudah aktif. Silakan masuk.</Alert>
        ) : null}
        {reset ? (
          <Alert tone="success">Password berhasil diganti, silakan masuk.</Alert>
        ) : null}
        {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
      </div>

      <form action={formAction} className="mt-5 space-y-4">
        <input type="hidden" name="next" value={next ?? ""} />

        <Field id="identifier" label="NIM atau email" error={state.fieldErrors?.identifier}>
          <Input
            ref={identifierRef}
            id="identifier"
            name="identifier"
            autoComplete="username"
            placeholder="2412005 atau 2412005@students.universitasmulia.ac.id"
            aria-invalid={state.fieldErrors?.identifier ? true : undefined}
            aria-describedby={describedBy("identifier", undefined, state.fieldErrors?.identifier)}
            required
          />
        </Field>

        <Field id="password" label="Password" error={state.fieldErrors?.password}>
          <PasswordInput
            ref={passwordRef}
            id="password"
            name="password"
            autoComplete="current-password"
            aria-invalid={state.fieldErrors?.password ? true : undefined}
            aria-describedby={describedBy("password", undefined, state.fieldErrors?.password)}
            required
          />
        </Field>

        <div className="flex justify-end">
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-brand-700 underline-offset-4 hover:underline"
          >
            Lupa password?
          </Link>
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Memproses..." : "Masuk"}
        </Button>
      </form>

      {state.pendingEmail ? (
        <div className="mt-4 rounded-field border border-warning/30 bg-warning-soft px-4 py-3">
          <p className="text-sm font-medium text-warning">
            Akun belum diverifikasi
          </p>
          <p className="mt-1 text-sm text-ink-soft">
            Periksa email kampusmu, atau minta link verifikasi baru.
          </p>
          <form action={resendAction} className="mt-3 flex flex-wrap items-center gap-2">
            <input type="hidden" name="identifier" value={state.pendingEmail} />
            <Button type="submit" variant="secondary" size="sm" disabled={resendPending}>
              {resendPending ? "Mengirim..." : "Kirim ulang link verifikasi"}
            </Button>
          </form>
          {resendState.notice ? (
            <p className="mt-2 text-xs text-ink-soft">{resendState.notice}</p>
          ) : null}
          {resendState.error ? (
            <p className="mt-2 text-xs font-medium text-danger">{resendState.error}</p>
          ) : null}
          {resendState.emailSent === false && !resendState.demoLink ? (
            <p className="mt-2 text-xs font-medium text-warning">
              Email belum terkirim. Coba lagi beberapa saat lagi.
            </p>
          ) : null}
          {resendState.demoLink ? (
            <p className="mt-2 text-xs text-ink-soft">
              Mode demo,{" "}
              <Link
                href={resendState.demoLink}
                className="font-medium text-brand-700 underline"
              >
                buka tautan verifikasi
              </Link>
            </p>
          ) : null}
        </div>
      ) : null}

      <p className="mt-6 text-sm text-muted">
        Belum punya akun?{" "}
        <Link
          href="/register"
          className="font-medium text-brand-700 underline-offset-4 hover:underline"
        >
          Daftar
        </Link>
      </p>

      {demoMode && demoAccounts.length > 0 ? (
        <div className="mt-6 border-t border-line pt-4">
          <p className="text-xs font-medium text-muted">
            Mode demo: masuk cepat
          </p>
          <div className="mt-2 grid gap-2">
            {demoAccounts.map((account) => (
              <form key={account.email} action={demoLoginAction}>
                <input type="hidden" name="email" value={account.email} />
                <button
                  type="submit"
                  className="flex min-h-11 w-full items-center justify-between gap-3 rounded-field border border-line px-3 py-2 text-left text-sm text-ink-soft transition-colors hover:border-brand-700/40 hover:bg-brand-50"
                >
                  <span className="font-medium text-ink">{account.label}</span>
                  <span className="text-xs text-muted">{account.hint}</span>
                </button>
              </form>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
