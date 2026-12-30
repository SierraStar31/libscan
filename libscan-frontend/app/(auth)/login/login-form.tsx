"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import { loginSchema, type LoginValues } from "@/lib/schemas/auth";
import { http, toApiError } from "@/lib/http";
import { homeForRole } from "@/lib/auth/roles";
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
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const response = await axios.post<{ user: { role: "MEMBER" | "STAFF" | "ADMIN" } }>(
        "/api/session/login",
        values,
      );
      const target = next ?? homeForRole(response.data.user.role);
      router.push(target);
      router.refresh();
    } catch (error) {
      setFormError(toApiError(error).message);
    }
  });

  async function resendVerification() {
    setResending(true);
    setResendNotice(null);
    try {
      const identifier = getValues("identifier");
      const response = await http.post<{ notice?: string }>(
        "/auth/resend-verification",
        { identifier },
      );
      setResendNotice(response.data.notice ?? "Link verifikasi baru telah dikirim.");
    } catch (error) {
      setFormError(toApiError(error).message);
    } finally {
      setResending(false);
    }
  }

  async function demoLogin(email: string) {
    setFormError(null);
    try {
      const response = await axios.post<{
        user: { role: "MEMBER" | "STAFF" | "ADMIN" };
      }>("/api/session/demo-login", { email });
      router.push(homeForRole(response.data.user.role));
      router.refresh();
    } catch (error) {
      setFormError(toApiError(error).message);
    }
  }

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
        {formError ? <Alert tone="danger">{formError}</Alert> : null}
        {resendNotice ? <Alert tone="info">{resendNotice}</Alert> : null}
      </div>

      <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
        <Field id="identifier" label="NIM atau email" error={errors.identifier?.message}>
          <Input
            id="identifier"
            autoComplete="username"
            placeholder="2412005 atau 2412005@students.universitasmulia.ac.id"
            aria-invalid={errors.identifier ? true : undefined}
            aria-describedby={describedBy("identifier", undefined, errors.identifier?.message)}
            {...register("identifier")}
          />
        </Field>

        <Field id="password" label="Password" error={errors.password?.message}>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={describedBy("password", undefined, errors.password?.message)}
            {...register("password")}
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

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? "Masuk…" : "Masuk"}
        </Button>

        {formError && /verifikasi/i.test(formError) ? (
          <button
            type="button"
            onClick={resendVerification}
            disabled={resending}
            className="text-sm font-medium text-brand-700 underline-offset-4 hover:underline disabled:opacity-50"
          >
            {resending ? "Mengirim…" : "Kirim ulang link verifikasi"}
          </button>
        ) : null}

        <p className="text-center text-sm text-muted">
          Belum punya akun?{" "}
          <Link
            href="/register"
            className="font-medium text-brand-700 underline-offset-4 hover:underline"
          >
            Daftar
          </Link>
        </p>
      </form>

      {demoMode && demoAccounts.length > 0 ? (
        <div className="mt-6 border-t border-line pt-4">
          <p className="text-xs font-medium text-muted">
            Mode demo: masuk cepat
          </p>
          <div className="mt-2 grid gap-2">
            {demoAccounts.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => demoLogin(account.email)}
                className="flex min-h-11 w-full items-center justify-between gap-3 rounded-field border border-line px-3 py-2 text-left text-sm text-ink-soft transition-colors hover:border-brand-700/40 hover:bg-brand-50"
              >
                <span className="font-medium text-ink">{account.label}</span>
                <span className="text-xs text-muted">{account.hint}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
