"use client";

import Link from "next/link";
import { useActionState } from "react";
import { resendVerificationAction, type AuthState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function ResendVerificationForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    resendVerificationAction,
    {},
  );

  return (
    <form action={formAction} className="mt-5 space-y-3">
      <Field id="resend-email" label="Email kampus" error={state.fieldErrors?.identifier}>
        <Input
          id="resend-email"
          name="identifier"
          type="email"
          placeholder="2412005@students.universitasmulia.ac.id"
          required
        />
      </Field>
      <Button type="submit" disabled={pending}>
        {pending ? "Mengirim..." : "Kirim ulang link verifikasi"}
      </Button>

      {state.notice ? (
        <p className="text-sm text-ink-soft">{state.notice}</p>
      ) : null}
      {state.error ? (
        <p className="text-sm font-medium text-danger">{state.error}</p>
      ) : null}
      {state.emailSent === false && !state.demoLink ? (
        <p className="text-sm font-medium text-warning">
          Email belum terkirim. Coba lagi beberapa saat lagi.
        </p>
      ) : null}
      {state.demoLink ? (
        <p className="text-sm text-ink-soft">
          Mode demo,{" "}
          <Link href={state.demoLink} className="font-medium text-brand-700 underline">
            buka tautan verifikasi
          </Link>
        </p>
      ) : null}
    </form>
  );
}
