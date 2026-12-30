"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerSchema, type RegisterValues } from "@/lib/schemas/auth";
import { EMAIL_DOMAIN } from "@/lib/schemas/common";
import { http, toApiError } from "@/lib/http";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { describedBy, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

type RegisterResult = {
  notice?: string;
  pendingEmail?: string;
  demoLink?: string;
  demoEmail?: string;
  emailSent?: boolean;
};

const DOMAIN = EMAIL_DOMAIN;

export function RegisterForm() {
  const [formError, setFormError] = useState<string | null>(null);
  const [result, setResult] = useState<RegisterResult | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { nim: "", email: "", name: "", password: "", confirmation: "" },
  });

  const nim = watch("nim") ?? "";
  const email = watch("email") ?? "";

  function onNimChange(raw: string) {
    const next = raw.replace(/\D/g, "").slice(0, 7);
    const previousAuto = nim ? `${nim}@${DOMAIN}` : "";
    setValue("nim", next, { shouldValidate: true });
    if (email === "" || email === previousAuto) {
      setValue("email", next ? `${next}@${DOMAIN}` : "", { shouldValidate: true });
    }
  }

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const response = await http.post<RegisterResult>("/auth/register", values);
      setResult(response.data);
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.errors) {
        for (const [field, message] of Object.entries(apiError.errors)) {
          if (field in values) {
            setError(field as keyof RegisterValues, { message });
          }
        }
      }
      setFormError(apiError.message);
    }
  });

  if (result?.pendingEmail && result.notice) {
    return (
      <div className="rounded-card border border-line bg-paper p-6 sm:p-7">
        <h1 className="text-xl font-semibold text-ink">Cek email kampusmu</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Link verifikasi dikirim ke{" "}
          <span className="font-medium text-ink">{result.pendingEmail}</span>. Buka
          email tersebut untuk mengaktifkan akun.
        </p>
        <p className="mt-2 text-sm text-muted">Cek folder spam jika tidak ada.</p>

        {result.emailSent === false && !result.demoLink ? (
          <Alert tone="warning" className="mt-5" title="Email belum terkirim">
            <p>
              Kami gagal mengirim email verifikasi. Coba tautan di bawah ini atau
              kirim ulang dari halaman verifikasi.
            </p>
          </Alert>
        ) : null}

        {result.demoLink ? (
          <Alert tone="info" className="mt-5" title="Mode demo">
            <p>
              Pengiriman email belum aktif di lingkungan ini, jadi tautan
              verifikasi ditampilkan langsung.
            </p>
            <p className="mt-2">
              <Link
                href={result.demoLink}
                className="font-medium text-brand-700 underline"
              >
                Buka halaman verifikasi
              </Link>
            </p>
          </Alert>
        ) : null}

        <p className="mt-6 text-sm text-muted">
          Sudah verifikasi?{" "}
          <Link
            href="/login"
            className="font-medium text-brand-700 underline-offset-4 hover:underline"
          >
            Masuk
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-card border border-line bg-paper p-6 sm:p-7">
      <h1 className="text-xl font-semibold text-ink">Daftar anggota</h1>
      <p className="mt-1 text-sm text-muted">
        Gunakan NIM dan email kampus. Akun aktif setelah link verifikasi dibuka.
      </p>

      {formError ? (
        <Alert tone="danger" className="mt-4">
          {formError}
        </Alert>
      ) : null}

      <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
        <Field id="nim" label="NIM" hint="7 digit, contoh 2412005" error={errors.nim?.message}>
          <Input
            id="nim"
            inputMode="numeric"
            autoComplete="username"
            maxLength={7}
            aria-invalid={errors.nim ? true : undefined}
            aria-describedby={describedBy("nim", "7 digit, contoh 2412005", errors.nim?.message)}
            {...register("nim")}
            onChange={(event) => onNimChange(event.target.value)}
          />
        </Field>

        <Field
          id="email"
          label="Email kampus"
          hint={`Harus sama dengan NIM, contoh 2412005@${DOMAIN}`}
          error={errors.email?.message}
        >
          <Input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={describedBy(
              "email",
              `Harus sama dengan NIM, contoh 2412005@${DOMAIN}`,
              errors.email?.message,
            )}
            {...register("email")}
          />
        </Field>

        <Field id="name" label="Nama lengkap" error={errors.name?.message}>
          <Input
            id="name"
            autoComplete="name"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={describedBy("name", undefined, errors.name?.message)}
            {...register("name")}
          />
        </Field>

        <Field
          id="password"
          label="Password"
          hint="8 sampai 64 karakter, memuat huruf dan angka"
          error={errors.password?.message}
        >
          <PasswordInput
            id="password"
            autoComplete="new-password"
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={describedBy(
              "password",
              "8 sampai 64 karakter, memuat huruf dan angka",
              errors.password?.message,
            )}
            {...register("password")}
          />
        </Field>

        <Field
          id="confirmation"
          label="Konfirmasi password"
          error={errors.confirmation?.message}
        >
          <PasswordInput
            id="confirmation"
            autoComplete="new-password"
            aria-invalid={errors.confirmation ? true : undefined}
            aria-describedby={describedBy(
              "confirmation",
              undefined,
              errors.confirmation?.message,
            )}
            {...register("confirmation")}
          />
        </Field>

        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? "Mendaftarkan..." : "Daftar"}
        </Button>
      </form>

      <p className="mt-6 text-sm text-muted">
        Sudah punya akun?{" "}
        <Link
          href="/login"
          className="font-medium text-brand-700 underline-offset-4 hover:underline"
        >
          Masuk
        </Link>
      </p>
    </div>
  );
}
