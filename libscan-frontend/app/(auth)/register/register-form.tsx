"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { registerAction, type AuthState } from "@/lib/actions/auth";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { describedBy, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

const DOMAIN = "students.universitasmulia.ac.id";

export function RegisterForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    registerAction,
    {},
  );
  const [clientError, setClientError] = useState<string | null>(null);
  const [nim, setNim] = useState("");
  const [email, setEmail] = useState("");
  const nimRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmationRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const errors = state.fieldErrors;
    if (!errors) return;
    if (errors.nim) nimRef.current?.focus();
    else if (errors.email) emailRef.current?.focus();
    else if (errors.name) nameRef.current?.focus();
    else if (errors.password) passwordRef.current?.focus();
    else if (errors.confirmation) confirmationRef.current?.focus();
  }, [state.fieldErrors]);

  if (state.pendingEmail && state.notice) {
    return (
      <div className="rounded-card border border-line bg-paper p-6 sm:p-7">
        <h1 className="text-xl font-semibold text-ink">Cek email kampusmu</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Link verifikasi dikirim ke{" "}
          <span className="font-medium text-ink">{state.pendingEmail}</span>. Buka
          email tersebut untuk mengaktifkan akun.
        </p>
        <p className="mt-2 text-sm text-muted">Cek folder spam jika tidak ada.</p>

        {state.emailSent === false && !state.demoLink ? (
          <Alert tone="warning" className="mt-5" title="Email belum terkirim">
            <p>
              Kami gagal mengirim email verifikasi. Coba tautan di bawah ini atau
              kirim ulang dari halaman verifikasi.
            </p>
          </Alert>
        ) : null}

        {state.demoLink ? (
          <Alert tone="info" className="mt-5" title="Mode demo">
            <p>
              Pengiriman email belum aktif di lingkungan ini, jadi tautan
              verifikasi ditampilkan langsung.
            </p>
            <p className="mt-2">
              <Link
                href={state.demoLink}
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

      {state.error ? (
        <Alert tone="danger" className="mt-4">
          {state.error}
        </Alert>
      ) : null}

      <form
        action={formAction}
        className="mt-5 space-y-4"
        onSubmit={(event) => {
          const password = passwordRef.current?.value ?? "";
          const confirmation = confirmationRef.current?.value ?? "";
          if (password !== confirmation) {
            event.preventDefault();
            setClientError("Konfirmasi password tidak sama");
            confirmationRef.current?.focus();
            return;
          }
          setClientError(null);
        }}
      >
        <Field
          id="nim"
          label="NIM"
          hint="7 digit, contoh 2412005"
          error={state.fieldErrors?.nim}
        >
          <Input
            ref={nimRef}
            id="nim"
            name="nim"
            inputMode="numeric"
            autoComplete="username"
            maxLength={7}
            value={nim}
            aria-invalid={state.fieldErrors?.nim ? true : undefined}
            aria-describedby={describedBy(
              "nim",
              "7 digit, contoh 2412005",
              state.fieldErrors?.nim,
            )}
            onChange={(event) => {
              const next = event.target.value.replace(/\D/g, "").slice(0, 7);
              const previousAuto = nim ? `${nim}@${DOMAIN}` : "";
              setNim(next);
              setEmail((current) =>
                current === "" || current === previousAuto
                  ? next
                    ? `${next}@${DOMAIN}`
                    : ""
                  : current,
              );
            }}
            required
          />
        </Field>

        <Field
          id="email"
          label="Email kampus"
          hint={`Harus sama dengan NIM, contoh 2412005@${DOMAIN}`}
          error={state.fieldErrors?.email}
        >
          <Input
            ref={emailRef}
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={state.fieldErrors?.email ? true : undefined}
            aria-describedby={describedBy(
              "email",
              `Harus sama dengan NIM, contoh 2412005@${DOMAIN}`,
              state.fieldErrors?.email,
            )}
            required
          />
        </Field>

        <Field id="name" label="Nama lengkap" error={state.fieldErrors?.name}>
          <Input
            ref={nameRef}
            id="name"
            name="name"
            autoComplete="name"
            aria-invalid={state.fieldErrors?.name ? true : undefined}
            aria-describedby={describedBy("name", undefined, state.fieldErrors?.name)}
            required
          />
        </Field>

        <Field
          id="password"
          label="Password"
          hint="8 sampai 64 karakter, memuat huruf dan angka"
          error={state.fieldErrors?.password}
        >
          <PasswordInput
            ref={passwordRef}
            id="password"
            name="password"
            autoComplete="new-password"
            aria-invalid={state.fieldErrors?.password ? true : undefined}
            aria-describedby={describedBy(
              "password",
              "8 sampai 64 karakter, memuat huruf dan angka",
              state.fieldErrors?.password,
            )}
            required
          />
        </Field>

        <Field
          id="confirmation"
          label="Konfirmasi password"
          error={clientError ?? state.fieldErrors?.confirmation}
        >
          <PasswordInput
            ref={confirmationRef}
            id="confirmation"
            name="confirmation"
            autoComplete="new-password"
            aria-invalid={
              clientError || state.fieldErrors?.confirmation ? true : undefined
            }
            aria-describedby={describedBy(
              "confirmation",
              undefined,
              clientError ?? state.fieldErrors?.confirmation,
            )}
            required
          />
        </Field>

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Mendaftarkan..." : "Daftar"}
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
