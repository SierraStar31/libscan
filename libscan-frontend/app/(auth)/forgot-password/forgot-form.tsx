"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { forgotPasswordSchema } from "@/lib/schemas/auth";
import { http, toApiError } from "@/lib/http";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { describedBy, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type ForgotValues = { identifier: string };

type ForgotResult = {
  notice?: string;
  sentAt?: string;
  emailSent?: boolean;
  demoLink?: string;
};

export function ForgotPasswordForm() {
  const [result, setResult] = useState<ForgotResult | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [now, setNow] = useState(0);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { identifier: "" },
  });

  useEffect(() => {
    if (!result?.sentAt) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [result?.sentAt]);

  const elapsed =
    now > 0 && result?.sentAt
      ? Math.floor((now - Date.parse(result.sentAt)) / 1000)
      : 0;
  const cooldown = result?.sentAt
    ? Math.max(0, Math.min(60, 60 - elapsed))
    : 0;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const response = await http.post<ForgotResult>(
        "/auth/forgot-password",
        values,
      );
      setResult(response.data);
    } catch (error) {
      setFormError(toApiError(error).message);
    }
  });

  return (
    <div className="rounded-card border border-line bg-paper p-6 sm:p-7">
      <h1 className="text-xl font-semibold text-ink">Lupa password</h1>
      <p className="mt-1 text-sm text-muted">
        Masukkan NIM atau email kampus. Kami akan mengirim tautan untuk mengatur
        ulang password.
      </p>

      {formError ? (
        <Alert tone="danger" className="mt-4">
          {formError}
        </Alert>
      ) : null}

      {result?.notice ? (
        <Alert tone="info" className="mt-4">
          {result.notice}
        </Alert>
      ) : null}

      {result?.emailSent === false && !result.demoLink ? (
        <Alert tone="warning" className="mt-3" title="Email belum terkirim">
          <p>
            Kami gagal mengirim email. Coba kirim ulang beberapa saat lagi, atau
            hubungi petugas perpustakaan.
          </p>
        </Alert>
      ) : null}

      {result?.demoLink ? (
        <Alert tone="info" className="mt-3" title="Mode demo">
          <Link href={result.demoLink} className="font-medium text-brand-700 underline">
            Buka tautan atur ulang password
          </Link>
        </Alert>
      ) : null}

      <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
        <Field
          id="identifier"
          label="NIM atau email"
          error={errors.identifier?.message}
        >
          <Input
            id="identifier"
            autoComplete="username"
            placeholder="2412005 atau 2412005@students.universitasmulia.ac.id"
            aria-invalid={errors.identifier ? true : undefined}
            aria-describedby={describedBy(
              "identifier",
              undefined,
              errors.identifier?.message,
            )}
            {...register("identifier")}
          />
        </Field>

        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? "Mengirim..." : "Kirim link"}
        </Button>

        {result?.notice ? (
          <Button
            type="submit"
            variant="secondary"
            className="w-full"
            disabled={cooldown > 0 || isSubmitting}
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
